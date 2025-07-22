import React, { useState, useEffect } from 'react';
import { Plus, FolderOpen, Calendar, Trash2, Copy, Download, Upload, Search, ArrowRight, Edit2, Check, X, RefreshCw, AlertCircle, CheckCircle, Database, WifiOff } from 'lucide-react';
import { Project } from '../../types';
import { useProjectManager } from '../../hooks/useProjectManager';
import SyncStatusIndicator from './SyncStatusIndicator';
// Firebase connection indicator removed

interface ProjectsViewProps {
  onProjectSelect?: (projectId: string) => void;
}

const ProjectsView: React.FC<ProjectsViewProps> = ({ onProjectSelect }) => {
  const { 
    projects, 
    currentProject, 
    syncStatus,
    lastSyncTime,
    connectionLatency,
    createProject, 
    switchProject, 
    deleteProject, 
    duplicateProject,
    exportProject,
    importProject,
    updateProject
    // forceSync removed in cloud-only approach
  } = useProjectManager();
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<{id: string, name: string} | null>(null);
  // File input ref for project import functionality - used in handleImportClick
  const [projectsLoaded, setProjectsLoaded] = useState(false);

  // Log projects when they change
  useEffect(() => {
    // Defensive check for projects array
    if (!projects) {
      console.warn('Projects array is undefined in ProjectsView');
      return;
    }
    
    console.log('Projects in ProjectsView:', projects.map(p => p?.name || 'Unnamed'));
    if (projects.length > 0 && !projectsLoaded) {
      setProjectsLoaded(true);
    }
  }, [projects, projectsLoaded]);

  useEffect(() => {
    console.log('[ProjectsView State] importJson length:', importJson.length, 'isImporting:', isImporting);
  }, [importJson, isImporting]);
  
  // Ensure projects is always an array even if undefined
  const safeProjects = Array.isArray(projects) ? projects : [];

  const handleCreateProject = async () => {
    if (formData.name.trim()) {
      const newProject = await createProject(formData.name, formData.description);
      setFormData({ name: '', description: '' });
      setShowCreateForm(false);
      // Automatically open the new project
      if (newProject) {
        onProjectSelect?.(newProject.id);
      }
    }
  };

  const handleProjectClick = (projectId: string) => {
    if (editingProject === projectId) return; // Don't switch if editing
    switchProject(projectId);
    onProjectSelect?.(projectId);
  };

  const handleStartEdit = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    console.log('🖊️ Starting edit for project:', project.id, project.name);
    setEditingProject(project.id);
    setEditName(project.name);
    setEditDescription(project.description);
  };

  const handleSaveEdit = async (projectId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    console.log('💾 Saving edit for project:', projectId, 'New name:', editName);
    
    const project = safeProjects.find(p => p.id === projectId);
    console.log('Project found:', project ? 'yes' : 'no');
    
    if (project && editName.trim()) {
      try {
        // In cloud-only approach, we only need to update in Supabase
        // and then the state will be updated automatically
        console.log('Updating project in Supabase:', projectId);
        
        // Update the project using the unified state's updateProject function
        await updateProject(projectId, {
          name: editName.trim(),
          description: editDescription.trim()
        });
        
        console.log('✅ Project updated successfully');
      } catch (error) {
        console.error('❌ Error updating project:', error);
        alert('Failed to update project name. Please try again.');
      }
    } else {
      console.log('❌ Project not found or empty name');
      if (!editName.trim()) {
        alert('Project name cannot be empty');
      }
    }
    
    setEditingProject(null);
    setEditName('');
    setEditDescription('');
  };

  const handleCancelEdit = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingProject(null);
    setEditName('');
    setEditDescription('');
  };

  const handleKeyPress = (e: React.KeyboardEvent, projectId: string) => {
    if (e.key === 'Enter') {
      handleSaveEdit(projectId);
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('[ProjectsView] handleFileImport triggered.');
    const file = event.target.files?.[0];
    if (!file) {
      setImportError('No file selected. Please select a JSON file.');
      return;
    }

    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      setImportError('Invalid file type. Please select a JSON file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (text) {
          console.log('[ProjectsView] File read successfully, size:', text.length);
          setImportJson(text);
          setImportError('');
          setImportSuccess(`Successfully loaded file: ${file.name}`);
        } else {
          setImportError('The selected file is empty.');
        }
      } catch (error) {
        console.error('Error reading file:', error instanceof Error ? error.message : String(error));
        setImportError('Failed to read the file. Please try again with a different file.');
      }
    };

    reader.onerror = () => {
      setImportError('Error reading the file. The file might be corrupted or inaccessible.');
    };

    reader.readAsText(file);

    // Reset the file input to allow selecting the same file again
    event.target.value = '';
  };

  const handleJsonImport = async () => {
    console.log('[ProjectsView] handleJsonImport triggered.');
    try {
      setImportError('');
      setImportSuccess('');
      setIsImporting(true);
      
      if (!importJson.trim()) {
        setImportError('Please provide valid JSON data');
        setIsImporting(false);
        return;
      }
      
      let parsedData;
      try {
        // Parse JSON to validate format and structure
        parsedData = JSON.parse(importJson);
        
        // Basic validation of expected project structure
        const isValidFormat = 
          (parsedData.name && parsedData.networkState) || 
          (parsedData.projectName && Array.isArray(parsedData.nodes) && Array.isArray(parsedData.connections));
        
        if (!isValidFormat) {
          setImportError('Invalid project format. The JSON must contain either a project with name and networkState or projectName with nodes and connections.');
          setIsImporting(false);
          return;
        }
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        setImportError('Invalid JSON format. Please check your data for syntax errors.');
        setIsImporting(false);
        return;
      }
      
      // Create a file object from the JSON string
      const blob = new Blob([importJson], { type: 'application/json' });
      const file = new File([blob], 'project.json', { type: 'application/json' });
      
      // Import the project
      console.log('Attempting to import project from ProjectsView...');
      const newProject = await importProject(file);
      
      if (newProject) {
        setImportSuccess(`Successfully imported project: ${newProject.name}`);
        setImportJson('');
        setTimeout(() => {
          setShowImportForm(false);
          setImportSuccess('');
          // Automatically open the new project
          if (onProjectSelect && newProject.id) {
            onProjectSelect(newProject.id);
          }
        }, 2000);
      } else {
        setImportError('Failed to import project. Please ensure your JSON contains valid project data with the required fields.');
      }
    } catch (error) {
      console.error('Import error:', error instanceof Error ? error.message : String(error));
      setImportError(`An error occurred during import: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsImporting(false);
    }
  };

  const filteredProjects = safeProjects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (project.description && project.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Force a sync when the component mounts
  useEffect(() => {
    // Force sync on component mount - disabled as we're now using cloud-only approach
    const timer = setTimeout(() => {
      // No longer needed with cloud-only approach
      console.log('🔄 Cloud-only sync approach active - automatic sync disabled');
    }, 500);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      {/* Header with Sync Status */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <Database className="w-5 h-5 md:w-6 md:h-6 text-blue-600 dark:text-blue-500" />
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-200">Neural Network Projects</h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm">Local storage with optional cloud sync</p>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
          {/* Sync Status and Controls */}
          <div className="flex items-center space-x-2">
            <SyncStatusIndicator 
              status={syncStatus as 'synced' | 'syncing' | 'offline' | 'error'} 
              lastSyncTime={lastSyncTime ? new Date(lastSyncTime) : undefined}
            />
            
            {syncStatus === 'error' && (
              <button
                onClick={() => console.log('Cloud-only approach - manual sync not needed')}
                className="flex items-center space-x-1 px-2 py-1 text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors touch-manipulation"
                title="Sync happens automatically"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            )}
            
            {connectionLatency && (
              <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded hidden sm:block">
                {connectionLatency}ms
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowImportForm(true)}
              className="flex items-center space-x-2 px-3 md:px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 transition-colors touch-manipulation"
            >
              <Upload className="w-4 h-4" />
              <span className="text-sm md:text-base">Import</span>
            </button>
            
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center space-x-2 px-3 md:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors touch-manipulation"
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm md:text-base">New Project</span>
            </button>
          </div>
        </div>
      </div>

      {/* Storage Status Info */}
      {syncStatus === 'offline' && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <WifiOff className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-yellow-800 dark:text-yellow-300">Working Offline</h4>
              <p className="text-yellow-700 dark:text-yellow-400 text-sm mt-1">
                Your projects are saved locally. Cloud sync is not configured or unavailable.
              </p>
              <div className="mt-2 p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded text-xs">
                <strong>To enable cloud sync:</strong> Set up a backend API and configure <code className="bg-yellow-200 dark:bg-yellow-900/50 px-1 rounded">VITE_API_URL</code> in your .env file
              </div>
            </div>
          </div>
        </div>
      )}

      {syncStatus === 'error' && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-red-800 dark:text-red-300">Cloud Sync Error</h4>
              <p className="text-red-700 dark:text-red-400 text-sm mt-1">
                Unable to connect to the cloud API. Please check:
              </p>
              <ul className="text-red-700 dark:text-red-400 text-sm mt-2 list-disc list-inside space-y-1">
                <li>Your API server is running and accessible</li>
                <li>The API URL is correct in your environment variables</li>
                <li>Your internet connection is working</li>
                <li>The API service is operational</li>
              </ul>
              <p className="text-red-700 dark:text-red-400 text-sm mt-2">
                Your changes are saved locally and will sync when the connection is restored.
              </p>
            </div>
          </div>
        </div>
      )}

      {syncStatus === 'synced' && lastSyncTime && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            <div>
              <h4 className="font-medium text-green-800 dark:text-green-300">Cloud Sync Active</h4>
              <p className="text-green-700 dark:text-green-400 text-sm">
                All projects are synced to the cloud. Last sync: {lastSyncTime ? new Date(lastSyncTime).toLocaleTimeString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search projects..."
          className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
        />
      </div>

      {/* Import JSON Form */}
      {showImportForm && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Import Project from JSON</h3>
            <button
              onClick={() => {
                setShowImportForm(false);
                setImportJson('');
                setImportError('');
                setImportSuccess('');
              }}
              className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {importError && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <div className="text-red-700 dark:text-red-400 text-sm">{importError}</div>
              </div>
            </div>
          )}
          
          {importSuccess && (
            <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg">
              <div className="flex items-start space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                <div className="text-green-700 dark:text-green-400 text-sm">{importSuccess}</div>
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Project JSON
              </label>
              <textarea
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder='Paste JSON here or use the "Import" button to select a file'
                rows={10}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-mono text-sm"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <label className="flex items-center space-x-2 px-3 py-2 bg-slate-600 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-700 dark:hover:bg-slate-600 cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span>Select File</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </label>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowImportForm(false);
                    setImportJson('');
                    setImportError('');
                    setImportSuccess('');
                  }}
                  className="px-4 py-2 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-400 dark:hover:bg-slate-600 transition-colors"
                >
                  Cancel
                </button>
                
                <button
                  onClick={handleJsonImport}
                  disabled={!importJson.trim() || isImporting}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isImporting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Importing...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Import Project</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Form */}
      {showCreateForm && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Create New Project</h3>
            <button
              onClick={() => setShowCreateForm(false)}
              className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Project Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter project name"
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your project"
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white resize-none"
              />
            </div>
            
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
              <button
                onClick={handleCreateProject}
                disabled={!formData.name.trim()}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
              >
                Create & Open Project
              </button>
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 sm:flex-none px-4 py-2 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-400 dark:hover:bg-slate-600 active:bg-slate-500 dark:active:bg-slate-500 transition-colors touch-manipulation"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Current Project */}
      {currentProject && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-4 md:p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-2">
                <FolderOpen className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300">Current Project</h3>
                <SyncStatusIndicator 
                  status={syncStatus as 'synced' | 'syncing' | 'offline' | 'error'} 
                  lastSyncTime={lastSyncTime ? new Date(lastSyncTime) : undefined}
                  className="scale-75"
                />
              </div>
              
              {/* Editable Project Name */}
              <div className="mb-2">
                {editingProject === currentProject.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => handleKeyPress(e, currentProject.id)}
                      className="text-xl font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700 border border-blue-300 dark:border-blue-700 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full"
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      onKeyDown={(e) => e.key === 'Escape' && handleCancelEdit()}
                      className="w-full text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-700 border border-blue-300 dark:border-blue-700 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      rows={2}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={(e) => handleSaveEdit(currentProject.id, e)}
                        className="flex items-center space-x-1 px-2 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 active:bg-green-800 transition-colors touch-manipulation"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="flex items-center space-x-1 px-2 py-1 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-sm hover:bg-slate-400 dark:hover:bg-slate-600 active:bg-slate-500 dark:active:bg-slate-500 transition-colors touch-manipulation"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="group">
                    <div className="flex items-center space-x-2">
                      <h4 className="text-xl font-bold text-slate-800 dark:text-slate-200 break-words">{currentProject.name}</h4>
                      <button
                        onClick={(e) => handleStartEdit(currentProject, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-all touch-manipulation"
                        title="Edit project name"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 mt-1 break-words">{currentProject.description}</p>
                  </div>
                )}
              </div>
              
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 text-sm mt-4">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Nodes:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{currentProject?.networkState?.nodes?.length || 0}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Connections:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{currentProject?.networkState?.connections?.length || 0}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Scenarios:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{currentProject?.networkState?.scenarios?.length || 0}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Layers:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{currentProject?.settings?.layers?.length || 0}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Last Modified:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{new Date(currentProject.lastModified).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end space-y-2 sm:space-y-0 sm:space-x-2 lg:space-x-0 lg:space-y-2">
              <button
                onClick={() => onProjectSelect?.(currentProject.id)}
                className="flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors touch-manipulation"
              >
                <span>Open Project</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="flex space-x-2">
                <button
                  onClick={() => exportProject(currentProject.id)}
                  className="p-2 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/20 active:bg-blue-200 dark:active:bg-blue-900/30 rounded-lg transition-colors touch-manipulation"
                  title="Export Project"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => duplicateProject(currentProject.id)}
                  className="p-2 text-slate-600 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 active:bg-green-200 dark:active:bg-green-900/30 rounded-lg transition-colors touch-manipulation"
                  title="Duplicate Project"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Projects Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
        {filteredProjects.map(project => (
          <div
            key={project.id}
            className={`bg-white dark:bg-slate-800 border rounded-lg p-4 md:p-6 hover:shadow-lg transition-all cursor-pointer group touch-manipulation ${
              currentProject?.id === project.id 
                ? 'border-blue-500 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20' 
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
            onClick={() => handleProjectClick(project.id)}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-2 flex-1 min-w-0">
                <FolderOpen className={`w-5 h-5 flex-shrink-0 ${
                  currentProject?.id === project.id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                }`} />
                
                {/* Editable Project Name */}
                {editingProject === project.id ? (
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => handleKeyPress(e, project.id)}
                    className="font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700 border border-blue-300 dark:border-blue-700 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent flex-1 min-w-0"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <div className="flex items-center space-x-1 flex-1 min-w-0 group/name">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate">{project.name}</h3>
                    <button
                      onClick={(e) => handleStartEdit(project, e)}
                      className="opacity-0 group-hover/name:opacity-100 p-1 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-all flex-shrink-0 touch-manipulation"
                      title="Edit project name"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
              
              {/* Action Buttons */}
              {editingProject === project.id ? (
                <div className="flex items-center space-x-1 flex-shrink-0">
                  <button
                    onClick={(e) => handleSaveEdit(project.id, e)}
                    className="p-1 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 active:bg-green-200 dark:active:bg-green-900/30 rounded transition-colors touch-manipulation"
                    title="Save"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-slate-200 dark:active:bg-slate-600 rounded transition-colors touch-manipulation"
                    title="Cancel"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      exportProject(project.id);
                    }}
                    className="p-1 text-slate-400 dark:text-slate-500 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 active:bg-green-200 dark:active:bg-green-900/30 rounded transition-colors touch-manipulation"
                    title="Export"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateProject(project.id);
                    }}
                    className="p-1 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/20 active:bg-blue-200 dark:active:bg-blue-900/30 rounded transition-colors touch-manipulation"
                    title="Duplicate"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      
                      // Set the project to delete and show confirmation dialog
                      setProjectToDelete({
                        id: project.id,
                        name: project.name || 'Unnamed project'
                      });
                      setShowDeleteConfirm(true);
                    }}
                    className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20 active:bg-red-200 dark:active:bg-red-900/30 rounded transition-colors touch-manipulation"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
            
            {/* Editable Description */}
            {editingProject === project.id ? (
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && handleCancelEdit()}
                className="w-full text-slate-600 dark:text-slate-400 text-sm bg-white dark:bg-slate-700 border border-blue-300 dark:border-blue-700 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none mb-4"
                rows={2}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <p className="text-slate-600 dark:text-slate-400 text-sm mb-4 line-clamp-2 break-words">{project.description}</p>
            )}
            
            <div className="grid grid-cols-3 gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
              <div>
                <span className="font-medium">{project?.networkState?.nodes?.length || 0}</span> nodes
              </div>
              <div>
                <span className="font-medium">{project?.networkState?.connections?.length || 0}</span> connections
              </div>
              <div>
                <span className="font-medium">{project?.networkState?.scenarios?.length || 0}</span> scenarios
              </div>
            </div>
            
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>{new Date(project.lastModified).toLocaleDateString()}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                {currentProject?.id === project.id && (
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full">
                    Active
                  </span>
                )}
                <ArrowRight className="w-3 h-3 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredProjects.length === 0 && (
        <div className="text-center py-12">
          <FolderOpen className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">
            {searchTerm ? 'No projects found' : 'No projects yet'}
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            {searchTerm 
              ? 'Try adjusting your search terms' 
              : 'Create your first neural network project to get started'
            }
          </p>
          {!searchTerm && (
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4">
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors touch-manipulation"
              >
                Create New Project
              </button>
              <button
                onClick={() => setShowImportForm(true)}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 transition-colors touch-manipulation"
              >
                Import from JSON
              </button>
            </div>
          )}
        </div>
      )}

      {/* Statistics */}
      <div className="flex justify-center">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 w-64">
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 text-center">{safeProjects.length}</div>
          <div className="text-sm text-slate-600 dark:text-slate-400 text-center">Total Projects</div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && projectToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">Delete Project</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Are you sure you want to delete the project <span className="font-semibold">"{projectToDelete.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    console.log(`🗑️ Deleting project: ${projectToDelete.name} (${projectToDelete.id})`);
                    
                    // Call the deleteProject function
                    await deleteProject(projectToDelete.id);
                    
                    // If we reach here without an error, the deletion was successful
                    console.log(`✅ Project "${projectToDelete.name}" deleted successfully`);
                  } catch (error) {
                    console.error(`❌ Error deleting project "${projectToDelete.name}" (${projectToDelete.id}):`, error);
                    alert(`Error deleting project "${projectToDelete.name}". Please try again.`);
                  } finally {
                    setShowDeleteConfirm(false);
                    setProjectToDelete(null);
                  }
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 active:bg-red-800 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectsView;