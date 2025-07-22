import { 
  KeywordStore, 
  KeywordCategory, 
  Keyword, 
  KeywordServiceInterface, 
  KeywordStoreEvent, 
  KeywordUsageStats, 
  KeywordSearchResult,
  LegacyKeywordData,
  MigrationResult
} from './types';

export class KeywordService implements KeywordServiceInterface {
  private static instance: KeywordService;
  private store: KeywordStore;
  private subscribers: Set<(event: KeywordStoreEvent) => void> = new Set();

  private constructor() {
    this.store = this.createEmptyStore();
  }

  public static getInstance(): KeywordService {
    if (!KeywordService.instance) {
      KeywordService.instance = new KeywordService();
    }
    return KeywordService.instance;
  }

  private createEmptyStore(): KeywordStore {
    return {
      categories: new Map(),
      keywords: new Map(),
      nodeAssignments: new Map(),
      lastUpdated: Date.now(),
      projectId: undefined
    };
  }

  private emit(event: KeywordStoreEvent): void {
    this.store.lastUpdated = Date.now();
    this.subscribers.forEach(callback => {
      try {
        callback(event);
      } catch (error) {
        console.error('Error in keyword service subscriber:', error);
      }
    });
  }

  private ensureUniversalCategory(): void {
    const universalExists = Array.from(this.store.categories.values())
      .some(cat => cat.name === 'Universal Keywords');
    
    if (!universalExists) {
      const universalCategory: KeywordCategory = {
        id: crypto.randomUUID(),
        name: 'Universal Keywords',
        description: 'General keywords that apply across multiple contexts',
        color: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/30 dark:text-gray-300 dark:border-gray-800/30',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      this.store.categories.set(universalCategory.id, universalCategory);
      this.emit({ type: 'CATEGORY_CREATED', payload: universalCategory });
    }
  }

  // Core operations
  public async loadProject(projectId: string): Promise<void> {
    try {
      // Reset store
      this.store = this.createEmptyStore();
      this.store.projectId = projectId;

      // Load from Supabase (you'll need to implement this based on your existing logic)
      const projectData = await this.loadProjectData(projectId);
      
      if (projectData) {
        await this.migrateFromLegacyData(projectData);
      }

      // Ensure Universal Keywords category exists
      this.ensureUniversalCategory();

      this.emit({ type: 'STORE_LOADED', payload: this.store });
    } catch (error) {
      this.emit({ 
        type: 'ERROR', 
        payload: { 
          message: `Failed to load project ${projectId}`, 
          error: error as Error 
        } 
      });
      throw error;
    }
  }

  public async saveProject(projectId: string): Promise<void> {
    try {
      // Convert store to saveable format
      const saveData = this.serializeStore();
      
      // Save to Supabase (implement based on your existing updateProject logic)
      await this.saveProjectData(projectId, saveData);
      
      // Also save to localStorage as backup
      localStorage.setItem(`keywords_${projectId}`, JSON.stringify(saveData));

      this.emit({ 
        type: 'STORE_SAVED', 
        payload: { projectId, timestamp: Date.now() } 
      });
    } catch (error) {
      this.emit({ 
        type: 'ERROR', 
        payload: { 
          message: `Failed to save project ${projectId}`, 
          error: error as Error 
        } 
      });
      throw error;
    }
  }

  // Category operations
  public createCategory(category: Omit<KeywordCategory, 'id' | 'createdAt' | 'updatedAt'>): string {
    const now = new Date();
    const newCategory: KeywordCategory = {
      ...category,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now
    };

    this.store.categories.set(newCategory.id, newCategory);
    this.emit({ type: 'CATEGORY_CREATED', payload: newCategory });
    
    return newCategory.id;
  }

  public updateCategory(id: string, updates: Partial<Omit<KeywordCategory, 'id' | 'createdAt'>>): void {
    const category = this.store.categories.get(id);
    if (!category) {
      throw new Error(`Category with id ${id} not found`);
    }

    const updatedCategory: KeywordCategory = {
      ...category,
      ...updates,
      updatedAt: new Date()
    };

    this.store.categories.set(id, updatedCategory);
    this.emit({ type: 'CATEGORY_UPDATED', payload: { id, updates } });
  }

  public deleteCategory(id: string): void {
    const category = this.store.categories.get(id);
    if (!category) {
      throw new Error(`Category with id ${id} not found`);
    }

    // Don't allow deleting Universal Keywords
    if (category.name === 'Universal Keywords') {
      throw new Error('Cannot delete Universal Keywords category');
    }

    // Move keywords to Universal Keywords
    const universalCategory = Array.from(this.store.categories.values())
      .find(cat => cat.name === 'Universal Keywords');
    
    if (universalCategory) {
      this.store.keywords.forEach(keyword => {
        if (keyword.categoryId === id) {
          keyword.categoryId = universalCategory.id;
          keyword.updatedAt = new Date();
        }
      });
    }

    this.store.categories.delete(id);
    this.emit({ type: 'CATEGORY_DELETED', payload: id });
  }

  public getCategory(id: string): KeywordCategory | undefined {
    return this.store.categories.get(id);
  }

  public getAllCategories(): KeywordCategory[] {
    return Array.from(this.store.categories.values())
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // Keyword operations
  public createKeyword(keyword: Omit<Keyword, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>): string {
    const now = new Date();
    const newKeyword: Keyword = {
      ...keyword,
      id: crypto.randomUUID(),
      usageCount: 0,
      createdAt: now,
      updatedAt: now
    };

    this.store.keywords.set(newKeyword.id, newKeyword);
    this.emit({ type: 'KEYWORD_CREATED', payload: newKeyword });
    
    return newKeyword.id;
  }

  public updateKeyword(id: string, updates: Partial<Omit<Keyword, 'id' | 'createdAt'>>): void {
    const keyword = this.store.keywords.get(id);
    if (!keyword) {
      throw new Error(`Keyword with id ${id} not found`);
    }

    const updatedKeyword: Keyword = {
      ...keyword,
      ...updates,
      updatedAt: new Date()
    };

    this.store.keywords.set(id, updatedKeyword);
    this.emit({ type: 'KEYWORD_UPDATED', payload: { id, updates } });
  }

  public deleteKeyword(id: string): void {
    const keyword = this.store.keywords.get(id);
    if (!keyword) {
      throw new Error(`Keyword with id ${id} not found`);
    }

    // Remove from all node assignments
    this.store.nodeAssignments.forEach((keywordIds, nodeId) => {
      if (keywordIds.has(id)) {
        keywordIds.delete(id);
        this.emit({ type: 'KEYWORD_UNASSIGNED', payload: { nodeId, keywordId: id } });
      }
    });

    this.store.keywords.delete(id);
    this.emit({ type: 'KEYWORD_DELETED', payload: id });
  }

  public getKeyword(id: string): Keyword | undefined {
    return this.store.keywords.get(id);
  }

  public getAllKeywords(): Keyword[] {
    return Array.from(this.store.keywords.values())
      .sort((a, b) => a.text.localeCompare(b.text));
  }

  // Node assignment operations
  public assignKeywordToNode(nodeId: string, keywordId: string): void {
    const keyword = this.store.keywords.get(keywordId);
    if (!keyword) {
      throw new Error(`Keyword with id ${keywordId} not found`);
    }

    if (!this.store.nodeAssignments.has(nodeId)) {
      this.store.nodeAssignments.set(nodeId, new Set());
    }

    const assignments = this.store.nodeAssignments.get(nodeId)!;
    if (!assignments.has(keywordId)) {
      assignments.add(keywordId);
      
      // Update usage count
      keyword.usageCount++;
      keyword.updatedAt = new Date();
      
      this.emit({ type: 'KEYWORD_ASSIGNED', payload: { nodeId, keywordId } });
    }
  }

  public unassignKeywordFromNode(nodeId: string, keywordId: string): void {
    const assignments = this.store.nodeAssignments.get(nodeId);
    if (!assignments || !assignments.has(keywordId)) {
      return;
    }

    assignments.delete(keywordId);
    
    // Update usage count
    const keyword = this.store.keywords.get(keywordId);
    if (keyword && keyword.usageCount > 0) {
      keyword.usageCount--;
      keyword.updatedAt = new Date();
    }

    this.emit({ type: 'KEYWORD_UNASSIGNED', payload: { nodeId, keywordId } });
  }

  public getNodeKeywords(nodeId: string): Keyword[] {
    const assignments = this.store.nodeAssignments.get(nodeId);
    if (!assignments) return [];

    return Array.from(assignments)
      .map(keywordId => this.store.keywords.get(keywordId))
      .filter((keyword): keyword is Keyword => keyword !== undefined);
  }

  public getKeywordNodes(keywordId: string): string[] {
    const nodes: string[] = [];
    this.store.nodeAssignments.forEach((keywordIds, nodeId) => {
      if (keywordIds.has(keywordId)) {
        nodes.push(nodeId);
      }
    });
    return nodes;
  }

  // Query operations
  public getKeywordsByCategory(categoryId: string): Keyword[] {
    return Array.from(this.store.keywords.values())
      .filter(keyword => keyword.categoryId === categoryId)
      .sort((a, b) => a.text.localeCompare(b.text));
  }

  public searchKeywords(query: string): KeywordSearchResult[] {
    const lowerQuery = query.toLowerCase();
    const results: KeywordSearchResult[] = [];

    this.store.keywords.forEach(keyword => {
      const category = this.store.categories.get(keyword.categoryId);
      if (!category) return;

      let relevanceScore = 0;
      
      // Exact match gets highest score
      if (keyword.text.toLowerCase() === lowerQuery) {
        relevanceScore = 100;
      }
      // Starts with query gets high score
      else if (keyword.text.toLowerCase().startsWith(lowerQuery)) {
        relevanceScore = 80;
      }
      // Contains query gets medium score
      else if (keyword.text.toLowerCase().includes(lowerQuery)) {
        relevanceScore = 60;
      }
      // Description contains query gets low score
      else if (keyword.description?.toLowerCase().includes(lowerQuery)) {
        relevanceScore = 40;
      }

      if (relevanceScore > 0) {
        results.push({ keyword, category, relevanceScore });
      }
    });

    return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  public getUsageStats(): KeywordUsageStats {
    const keywordsByCategory: Record<string, number> = {};
    const keywordUsage: Array<{ keyword: Keyword; count: number }> = [];
    
    this.store.categories.forEach(category => {
      keywordsByCategory[category.name] = 0;
    });

    this.store.keywords.forEach(keyword => {
      const category = this.store.categories.get(keyword.categoryId);
      if (category) {
        keywordsByCategory[category.name]++;
      }
      keywordUsage.push({ keyword, count: keyword.usageCount });
    });

    const mostUsedKeywords = keywordUsage
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const unusedKeywords = keywordUsage
      .filter(item => item.count === 0)
      .map(item => item.keyword);

    return {
      totalKeywords: this.store.keywords.size,
      totalCategories: this.store.categories.size,
      keywordsByCategory,
      mostUsedKeywords,
      unusedKeywords
    };
  }

  // Event system
  public subscribe(callback: (event: KeywordStoreEvent) => void): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  public getStore(): KeywordStore {
    return { ...this.store };
  }

  // Private helper methods
  private async loadProjectData(projectId: string): Promise<LegacyKeywordData | null> {
    try {
      // Import the project storage to access Supabase data
      const { projectStorage } = await import('../utils/projectStorage');
      
      const project = await projectStorage.getProject(projectId);
      if (!project) {
        console.log(`Project ${projectId} not found`);
        return null;
      }

      // Extract keyword data from project settings and network state
      const legacyData: LegacyKeywordData = {
        keywordCategories: project.settings?.keywordCategories || [],
        keywords: project.settings?.keywords || [],
        nodeKeywords: {}
      };

      // Extract node keywords from network state
      if (project.networkState?.nodes) {
        for (const node of project.networkState.nodes) {
          if (node.keywords && node.keywords.length > 0) {
            if (!legacyData.nodeKeywords) {
              legacyData.nodeKeywords = {};
            }
            legacyData.nodeKeywords[node.id] = node.keywords;
          }
        }
      }

      console.log('Loaded legacy keyword data:', {
        categories: legacyData.keywordCategories?.length || 0,
        keywords: legacyData.keywords?.length || 0,
        nodeAssignments: Object.keys(legacyData.nodeKeywords || {}).length
      });

      return legacyData;
    } catch (error) {
      console.error('Failed to load project data:', error);
      return null;
    }
  }

  private async saveProjectData(projectId: string, data: {
    keywordCategories: KeywordCategory[];
    keywords: Keyword[];
    nodeAssignments: Record<string, string[]>;
    lastUpdated: number;
  }): Promise<void> {
    try {
      // Import the project storage to save to Supabase
      const { projectStorage } = await import('../utils/projectStorage');
      
      // Get current project to preserve other settings
      const currentProject = await projectStorage.getProject(projectId);
      if (!currentProject) {
        throw new Error(`Project ${projectId} not found`);
      }

      // Update the project settings with keyword data
      const updatedSettings = {
        ...currentProject.settings,
        keywordCategories: data.keywordCategories || [],
        keywords: data.keywords || []
      };

      // Update node assignments in network state
      const updatedNetworkState = { ...currentProject.networkState };
      if (data.nodeAssignments && updatedNetworkState.nodes) {
        // Convert keyword IDs back to keyword texts for node storage
        const keywordIdToText = new Map<string, string>();
        if (data.keywords) {
          for (const keyword of data.keywords) {
            keywordIdToText.set(keyword.id, keyword.text);
          }
        }

        // Update each node's keywords
        updatedNetworkState.nodes = updatedNetworkState.nodes.map(node => {
          const assignedKeywordIds = data.nodeAssignments[node.id] || [];
          const assignedKeywordTexts = assignedKeywordIds
            .map((id: string) => keywordIdToText.get(id))
            .filter((text: string | undefined): text is string => text !== undefined);
          
          return {
            ...node,
            keywords: assignedKeywordTexts
          };
        });
      }

      // Save the updated project
      await projectStorage.updateProject(projectId, {
        settings: updatedSettings,
        networkState: updatedNetworkState
      });

      console.log('Successfully saved keyword data to project:', {
        categories: data.keywordCategories?.length || 0,
        keywords: data.keywords?.length || 0,
        nodeAssignments: Object.keys(data.nodeAssignments || {}).length
      });
    } catch (error) {
      console.error('Failed to save project data:', error);
      throw error;
    }
  }

  private serializeStore(): {
    keywordCategories: KeywordCategory[];
    keywords: Keyword[];
    nodeAssignments: Record<string, string[]>;
    lastUpdated: number;
  } {
    return {
      keywordCategories: Array.from(this.store.categories.values()),
      keywords: Array.from(this.store.keywords.values()),
      nodeAssignments: Object.fromEntries(
        Array.from(this.store.nodeAssignments.entries()).map(([nodeId, keywordIds]) => [
          nodeId,
          Array.from(keywordIds)
        ])
      ),
      lastUpdated: this.store.lastUpdated
    };
  }

  private async migrateFromLegacyData(data: LegacyKeywordData): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: true,
      categoriesCreated: 0,
      keywordsMigrated: 0,
      nodeAssignments: 0,
      errors: []
    };

    try {
      // Migrate categories
      if (data.keywordCategories) {
        for (const legacyCategory of data.keywordCategories) {
          const category: KeywordCategory = {
            ...legacyCategory,
            createdAt: new Date(),
            updatedAt: new Date()
          };
          this.store.categories.set(category.id, category);
          result.categoriesCreated++;
        }
      }

      // Migrate keywords
      if (data.keywords) {
        for (const legacyKeyword of data.keywords) {
          const keyword: Keyword = {
            ...legacyKeyword,
            createdAt: new Date(),
            updatedAt: new Date()
          };
          this.store.keywords.set(keyword.id, keyword);
          result.keywordsMigrated++;
        }
      }

      // Migrate node assignments
      if (data.nodeKeywords) {
        for (const [nodeId, keywordTexts] of Object.entries(data.nodeKeywords)) {
          const keywordIds = new Set<string>();
          
          for (const keywordText of keywordTexts) {
            // Find keyword by text
            const keyword = Array.from(this.store.keywords.values())
              .find(k => k.text === keywordText);
            
            if (keyword) {
              keywordIds.add(keyword.id);
              result.nodeAssignments++;
            }
          }
          
          if (keywordIds.size > 0) {
            this.store.nodeAssignments.set(nodeId, keywordIds);
          }
        }
      }

    } catch (error) {
      result.success = false;
      result.errors.push((error as Error).message);
    }

    return result;
  }
}
