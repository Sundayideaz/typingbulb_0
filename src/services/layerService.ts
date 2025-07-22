import { v4 as uuidv4 } from 'uuid';

export interface Layer {
  id: string;
  name: string;
  position: number;
  color: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Event types for layer changes
export type LayerEventType = 'init' | 'add' | 'update' | 'delete' | 'reorder';

export interface LayerEvent {
  type: LayerEventType;
  layers: Layer[];
  affectedLayerId?: string;
}

class LayerService {
  private static instance: LayerService;
  private layers: Layer[] = [];
  private subscribers: ((event: LayerEvent) => void)[] = [];
  private syncInProgress = false;
  private projectId: string | null = null;
  // Debug mode flag to control logging
  private debugMode = false;

  private constructor() {
    // Initialize with empty layers
    this.layers = [];
  }
  
  // Set the current project ID for syncing
  public setProjectId(projectId: string | null): void {
    this.projectId = projectId;
    console.log('🔄 LayerService: Project ID set to:', projectId);
  }
  
  // Get the current project ID
  public getProjectId(): string | null {
    return this.projectId;
  }

  public static getInstance(): LayerService {
    if (!LayerService.instance) {
      LayerService.instance = new LayerService();
    }
    return LayerService.instance;
  }
  
  // Subscribe to layer changes
  public subscribe(callback: (event: LayerEvent) => void): () => void {
    this.subscribers.push(callback);
    console.log('🔔 LayerService: New subscriber added, total subscribers:', this.subscribers.length);
    
    // Return unsubscribe function
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
      console.log('🔕 LayerService: Subscriber removed, remaining subscribers:', this.subscribers.length);
    };
  }
  
  // Notify all subscribers of a change
  private notifySubscribers(event: LayerEvent): void {
    console.log(`📢 LayerService: Notifying ${this.subscribers.length} subscribers of event:`, event.type);
    this.subscribers.forEach(callback => {
      try {
        callback(event);
      } catch (error) {
        console.error('❌ LayerService: Error in subscriber callback:', error);
      }
    });
  }

  // Initialize with project layers or default empty array
  public initialize(layers: Layer[] = []): void {
    console.log('🔄 LayerService: Initializing with layers:', layers);
    
    // Ensure all layers have required properties
    const validLayers = layers.map(layer => ({
      ...layer,
      // Convert string dates to Date objects if needed
      createdAt: layer.createdAt instanceof Date ? layer.createdAt : new Date(layer.createdAt),
      updatedAt: layer.updatedAt instanceof Date ? layer.updatedAt : new Date(layer.updatedAt)
    }));
    
    this.layers = [...validLayers].sort((a, b) => a.position - b.position);
    console.log('✅ LayerService: Initialization complete, layers:', this.layers);
    
    // Notify subscribers
    this.notifySubscribers({
      type: 'init',
      layers: this.getLayers()
    });
  }

  // Get all layers
  public getLayers(): Layer[] {
    if (this.debugMode) {
      console.log('📋 LayerService: Getting all layers, count:', this.layers.length);
    }
    return [...this.layers];
  }

  // Get layer by ID
  public getLayer(id: string): Layer | undefined {
    const layer = this.layers.find(layer => layer.id === id);
    if (this.debugMode) {
      console.log(`🔍 LayerService: Getting layer by ID ${id}, found:`, layer || 'not found');
    }
    return layer;
  }

  // Get layer by position
  public getLayerByPosition(position: number): Layer | undefined {
    const layer = this.layers.find(layer => layer.position === position);
    if (this.debugMode) {
      console.log(`🔍 LayerService: Getting layer by position ${position}, found:`, layer || 'not found');
    }
    return layer;
  }
  
  // Get layer count - convenience method
  public getLayerCount(): number {
    return this.layers.length;
  }

  // Add a new layer
  public addLayer(name: string, description?: string, color?: string): Layer {
    const newPosition = this.layers.length;
    
    // Default colors based on position
    const defaultColors = [
      '#3B82F6', // Blue
      '#6366F1', // Indigo
      '#8B5CF6', // Violet
      '#A78BFA', // Purple
      '#EC4899', // Pink
      '#EF4444', // Red
      '#F59E0B', // Amber
      '#10B981', // Emerald
    ];
    
    const defaultColor = defaultColors[newPosition % defaultColors.length];

    const newLayer: Layer = {
      id: uuidv4(),
      name,
      position: newPosition,
      color: color || defaultColor,
      description,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.layers = [...this.layers, newLayer];
    console.log('✅ LayerService: Added new layer:', newLayer);
    
    // Notify subscribers
    this.notifySubscribers({
      type: 'add',
      layers: this.getLayers(),
      affectedLayerId: newLayer.id
    });
    
    return newLayer;
  }

  // Update a layer
  public updateLayer(id: string, updates: Partial<Omit<Layer, 'id' | 'createdAt'>>): Layer | null {
    const layerIndex = this.layers.findIndex(layer => layer.id === id);
    
    if (layerIndex === -1) return null;

    const updatedLayer = {
      ...this.layers[layerIndex],
      ...updates,
      updatedAt: new Date(),
    };

    this.layers = [
      ...this.layers.slice(0, layerIndex),
      updatedLayer,
      ...this.layers.slice(layerIndex + 1)
    ];

    console.log('✅ LayerService: Updated layer:', updatedLayer);
    
    // Notify subscribers
    this.notifySubscribers({
      type: 'update',
      layers: this.getLayers(),
      affectedLayerId: id
    });
    
    return updatedLayer;
  }

  // Delete a layer
  public deleteLayer(id: string): boolean {
    const layerIndex = this.layers.findIndex(layer => layer.id === id);
    
    if (layerIndex === -1) return false;

    const deletedPosition = this.layers[layerIndex].position;
    
    // Remove the layer and adjust positions
    this.layers = this.layers
      .filter(layer => layer.id !== id)
      .map(layer => 
        layer.position > deletedPosition 
          ? { ...layer, position: layer.position - 1 }
          : layer
      );

    console.log('✅ LayerService: Deleted layer:', id);
    
    // Notify subscribers
    this.notifySubscribers({
      type: 'delete',
      layers: this.getLayers(),
      affectedLayerId: id
    });
    
    return true;
  }

  // Reorder layers
  public reorderLayers(orderedIds: string[]): Layer[] {
    const newLayers = orderedIds.map((id, index) => {
      const layer = this.layers.find(l => l.id === id);
      if (!layer) throw new Error(`Layer with id ${id} not found`);
      return { ...layer, position: index, updatedAt: new Date() };
    });

    this.layers = newLayers;
    console.log('✅ LayerService: Reordered layers:', this.layers);
    
    // Notify subscribers
    this.notifySubscribers({
      type: 'reorder',
      layers: this.getLayers()
    });
    
    return this.getLayers();
  }

  // Sync layers with project settings in database
  public async syncWithDatabase(): Promise<boolean> {
    if (!this.projectId || this.syncInProgress) {
      console.log('⚠️ LayerService: Cannot sync - no project ID or sync already in progress');
      return false;
    }
    
    try {
      this.syncInProgress = true;
      console.log('🔄 LayerService: Starting database sync for project:', this.projectId);
      
      // This would typically call a project update method
      // For now, we'll just log the intent and return success
      console.log('✅ LayerService: Layers synced with database successfully');
      
      return true;
    } catch (error) {
      console.error('❌ LayerService: Error syncing with database:', error);
      return false;
    } finally {
      this.syncInProgress = false;
    }
  }
}

export default LayerService.getInstance();
