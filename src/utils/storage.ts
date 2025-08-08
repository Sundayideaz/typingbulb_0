import { NetworkState, Node, Connection, Scenario, ActivationRecord } from '../types';

const STORAGE_KEY = 'typing-bulb-data';
const BACKUP_KEY = 'typing-bulb-backup';
const LOG_KEY = 'typing-bulb-logs';
const STORAGE_VERSION = '1.1.0'; // Increment when storage format changes

export interface StorageData {
  networkState: NetworkState;
  lastSaved: Date;
  version: string;
  checkpoints: Checkpoint[];
}

export interface Checkpoint {
  id: string;
  name: string;
  timestamp: Date;
  networkState: NetworkState;
  description?: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  data?: any;
}

class StorageManager {
  private logs: LogEntry[] = [];
  private storageQuota: number | null = null;
  private storageUsage: number | null = null;

  constructor() {
    this.initLogs();
    this.checkStorageQuota();
  }

  private initLogs() {
    try {
      const savedLogs = localStorage.getItem(LOG_KEY);
      if (savedLogs) {
        const parsedLogs = JSON.parse(savedLogs);
        // Convert string dates to Date objects
        this.logs = parsedLogs.map((log: any) => ({
          ...log,
          timestamp: new Date(log.timestamp)
        }));
      }
    } catch (error) {
      console.error('Failed to load logs:', error);
      this.logs = [];
    }
  }

  private async checkStorageQuota() {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        this.storageQuota = estimate.quota || null;
        this.storageUsage = estimate.usage || null;
        
        if (this.storageQuota && this.storageUsage) {
          const usagePercentage = (this.storageUsage / this.storageQuota) * 100;
          if (usagePercentage > 80) {
            this.log('warn', `Storage usage high: ${usagePercentage.toFixed(1)}% (${this.formatBytes(this.storageUsage)} of ${this.formatBytes(this.storageQuota)})`);
          } else {
            this.log('info', `Storage usage: ${usagePercentage.toFixed(1)}% (${this.formatBytes(this.storageUsage)} of ${this.formatBytes(this.storageQuota)})`);
          }
        }
      }
    } catch (error) {
      console.error('Failed to check storage quota:', error);
    }
  }

  private formatBytes(bytes: number | null): string {
    if (bytes === null) return 'unknown';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  log(level: LogEntry['level'], message: string, data?: any) {
    const entry: LogEntry = {
      id: Date.now().toString(),
      timestamp: new Date(),
      level,
      message,
      data
    };
    
    this.logs.push(entry);
    
    // Keep only last 1000 logs
    if (this.logs.length > 1000) {
      this.logs = this.logs.slice(-1000);
    }
    
    // Save logs to localStorage with error handling
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(this.logs));
    } catch (error) {
      // If storage is full, remove older logs and try again
      if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        this.logs = this.logs.slice(-500); // Keep only the most recent 500 logs
        try {
          localStorage.setItem(LOG_KEY, JSON.stringify(this.logs));
        } catch (retryError) {
          console.error('Failed to save logs even after reducing size:', retryError);
        }
      } else {
        console.error('Failed to save logs:', error);
      }
    }
    
    console.log(`[${level.toUpperCase()}] ${message}`, data);
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  saveData(networkState: NetworkState): boolean {
    try {
      // Validate network state before saving
      if (!this.validateNetworkState(networkState)) {
        this.log('error', 'Invalid network state, not saving');
        return false;
      }

      const data: StorageData = {
        networkState,
        lastSaved: new Date(),
        version: STORAGE_VERSION,
        checkpoints: this.getCheckpoints()
      };

      // Create backup before saving
      const existingData = localStorage.getItem(STORAGE_KEY);
      if (existingData) {
        try {
          localStorage.setItem(BACKUP_KEY, existingData);
        } catch (backupError) {
          this.log('warn', 'Failed to create backup before saving', backupError);
          // Continue with save even if backup fails
        }
      }

      // Try to save with chunking if needed
      this.saveWithChunking(STORAGE_KEY, JSON.stringify(data));
      
      this.log('info', 'Data saved successfully', { nodes: networkState.nodes.length });
      return true;
    } catch (error) {
      this.log('error', 'Failed to save data', error);
      return false;
    }
  }

  private validateNetworkState(networkState: NetworkState): boolean {
    // Basic validation to ensure the network state has the expected structure
    if (!networkState) return false;
    if (!Array.isArray(networkState.nodes)) return false;
    if (!Array.isArray(networkState.connections)) return false;
    if (!Array.isArray(networkState.scenarios)) return false;
    
    // Check for required metrics
    if (!networkState.metrics) return false;
    
    return true;
  }

  private saveWithChunking(key: string, data: string): boolean {
    try {
      // Try direct save first
      localStorage.setItem(key, data);
      return true;
    } catch (error) {
      // If storage is full, try chunking
      if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        this.log('warn', 'Storage quota exceeded, attempting chunked save');
        
        // Clear any existing chunks
        for (let i = 0; i < localStorage.length; i++) {
          const storageKey = localStorage.key(i);
          if (storageKey && storageKey.startsWith(`${key}_chunk_`)) {
            localStorage.removeItem(storageKey);
          }
        }
        
        // Save metadata
        localStorage.setItem(`${key}_meta`, JSON.stringify({
          totalChunks: 0,
          totalSize: data.length,
          timestamp: new Date().toISOString()
        }));
        
        // Split data into chunks (max 500KB per chunk)
        const chunkSize = 500 * 1024; // 500KB
        const chunks = Math.ceil(data.length / chunkSize);
        
        for (let i = 0; i < chunks; i++) {
          const chunk = data.substring(i * chunkSize, (i + 1) * chunkSize);
          localStorage.setItem(`${key}_chunk_${i}`, chunk);
        }
        
        // Update metadata with chunk count
        localStorage.setItem(`${key}_meta`, JSON.stringify({
          totalChunks: chunks,
          totalSize: data.length,
          timestamp: new Date().toISOString()
        }));
        
        this.log('info', `Data saved in ${chunks} chunks`);
        return true;
      } else {
        throw error; // Re-throw other errors
      }
    }
  }

  private loadWithChunking(key: string): string | null {
    // Check if data is chunked
    const metaJson = localStorage.getItem(`${key}_meta`);
    if (!metaJson) {
      // Not chunked, load normally
      return localStorage.getItem(key);
    }
    
    try {
      const meta = JSON.parse(metaJson);
      if (!meta.totalChunks) {
        return localStorage.getItem(key);
      }
      
      // Reconstruct from chunks
      let data = '';
      for (let i = 0; i < meta.totalChunks; i++) {
        const chunk = localStorage.getItem(`${key}_chunk_${i}`);
        if (!chunk) {
          throw new Error(`Missing chunk ${i} of ${meta.totalChunks}`);
        }
        data += chunk;
      }
      
      this.log('info', `Loaded data from ${meta.totalChunks} chunks`);
      return data;
    } catch (error) {
      this.log('error', 'Failed to load chunked data', error);
      return null;
    }
  }

  loadData(): NetworkState | null {
    try {
      const data = this.loadWithChunking(STORAGE_KEY);
      if (!data) {
        this.log('info', 'No saved data found, creating default state');
        return this.getDefaultNetworkState();
      }

      const parsed: StorageData = JSON.parse(data);
      
      // Version check for migrations
      if (parsed.version !== STORAGE_VERSION) {
        this.log('info', `Data version mismatch: ${parsed.version} vs ${STORAGE_VERSION}, migrating`);
        // Implement migration logic here if needed
      }
      
      this.log('info', 'Data loaded successfully', { nodes: parsed.networkState.nodes.length });
      return parsed.networkState;
    } catch (error) {
      this.log('error', 'Failed to load data, using backup', error);
      return this.loadBackup();
    }
  }

  loadBackup(): NetworkState | null {
    try {
      const backup = this.loadWithChunking(BACKUP_KEY);
      if (!backup) {
        this.log('warn', 'No backup found, creating default state');
        return this.getDefaultNetworkState();
      }

      const parsed: StorageData = JSON.parse(backup);
      this.log('info', 'Backup loaded successfully');
      return parsed.networkState;
    } catch (error) {
      this.log('error', 'Failed to load backup, creating default state', error);
      return this.getDefaultNetworkState();
    }
  }

  createCheckpoint(networkState: NetworkState, name: string, description?: string): boolean {
    try {
      const checkpoints = this.getCheckpoints();
      const checkpoint: Checkpoint = {
        id: Date.now().toString(),
        name,
        timestamp: new Date(),
        networkState: JSON.parse(JSON.stringify(networkState)), // Deep clone
        description
      };

      checkpoints.push(checkpoint);
      
      // Keep only last 10 checkpoints
      const limitedCheckpoints = checkpoints.slice(-10);
      
      try {
        localStorage.setItem('typing-bulb-checkpoints', JSON.stringify(limitedCheckpoints));
      } catch (error) {
        // If storage is full, remove older checkpoints and try again
        if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
          const reducedCheckpoints = checkpoints.slice(-5); // Keep only the most recent 5 checkpoints
          localStorage.setItem('typing-bulb-checkpoints', JSON.stringify(reducedCheckpoints));
          this.log('warn', 'Storage quota exceeded, saved only the 5 most recent checkpoints');
        } else {
          throw error;
        }
      }
      
      this.log('info', 'Checkpoint created', { name, nodes: networkState.nodes.length });
      return true;
    } catch (error) {
      this.log('error', 'Failed to create checkpoint', error);
      return false;
    }
  }

  getCheckpoints(): Checkpoint[] {
    try {
      const data = localStorage.getItem('typing-bulb-checkpoints');
      if (!data) return [];
      
      const checkpoints = JSON.parse(data);
      
      // Convert string dates to Date objects
      return checkpoints.map((checkpoint: any) => ({
        ...checkpoint,
        timestamp: new Date(checkpoint.timestamp)
      }));
    } catch (error) {
      this.log('error', 'Failed to load checkpoints', error);
      return [];
    }
  }

  restoreCheckpoint(checkpointId: string): NetworkState | null {
    try {
      const checkpoints = this.getCheckpoints();
      const checkpoint = checkpoints.find(cp => cp.id === checkpointId);
      
      if (!checkpoint) {
        this.log('warn', 'Checkpoint not found', { checkpointId });
        return null;
      }

      this.log('info', 'Checkpoint restored', { name: checkpoint.name });
      return checkpoint.networkState;
    } catch (error) {
      this.log('error', 'Failed to restore checkpoint', error);
      return null;
    }
  }

  private getDefaultNetworkState(): NetworkState {
    // 🎯 DATABASE-ONLY: Return empty network state - let database-driven search populate nodes dynamically
    this.log('info', '🎯 Creating empty network state - database-driven nodes will be loaded dynamically');
    
    return {
      nodes: [], // Empty - nodes will be populated from database via enhanced search
      connections: [], // Empty - connections will be created dynamically
      scenarios: [], // Empty - scenarios will be database-driven
      activationHistory: [],
      metrics: {
        totalActivations: 0,
        averageActivationTime: 0,
        mostActiveNodes: [],
        connectionUtilization: 0,
        layerDistribution: {}
      }
    };
  }

  clearData(): boolean {
    try {
      // Create a list of all storage keys to remove
      const keysToRemove = [];
      
      // Add main storage keys
      keysToRemove.push(STORAGE_KEY, BACKUP_KEY, 'typing-bulb-checkpoints', LOG_KEY);
      
      // Add any chunked storage keys
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith(`${STORAGE_KEY}_chunk_`) || key.startsWith(`${BACKUP_KEY}_chunk_`))) {
          keysToRemove.push(key);
        }
      }
      
      // Remove all keys
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      this.logs = [];
      this.log('info', 'All data cleared');
      return true;
    } catch (error) {
      console.error('Failed to clear data:', error);
      return false;
    }
  }

  // Get storage usage statistics
  getStorageStats(): { used: number; total: number | null; percentage: number | null } {
    let used = 0;
    
    // Calculate current usage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('typing-bulb')) {
        used += localStorage.getItem(key)?.length || 0;
      }
    }
    
    return {
      used,
      total: this.storageQuota,
      percentage: this.storageQuota ? (used / this.storageQuota) * 100 : null
    };
  }
}

export const storage = new StorageManager();