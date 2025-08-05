/**
 * Node Activation Logger Service
 * 
 * Provides comprehensive logging for node activation events, patterns, and analytics.
 * Tracks user interactions, activation sequences, and performance metrics.
 */

export interface NodeActivationEvent {
  id: string;
  timestamp: number;
  nodeId: string;
  nodeName: string;
  layerId: string | number;
  layerName?: string;
  activationType: 'click' | 'double-click' | 'keyboard' | 'programmatic' | 'cascade';
  previousState: boolean;
  newState: boolean;
  userAgent?: string;
  sessionId: string;
  coordinates?: { x: number; y: number };
  modifierKeys?: {
    ctrl: boolean;
    shift: boolean;
    alt: boolean;
    meta: boolean;
  };
  activationDuration?: number; // Time since last activation
  cascadeDepth?: number; // For cascade activations
  parentNodeId?: string; // For cascade activations
}

export interface ActivationSequence {
  sequenceId: string;
  startTime: number;
  endTime?: number;
  events: NodeActivationEvent[];
  totalNodes: number;
  activatedNodes: number;
  deactivatedNodes: number;
  averageActivationTime: number;
  activationPattern: 'linear' | 'cluster' | 'random' | 'cascade';
}

export interface ActivationAnalytics {
  totalActivations: number;
  totalDeactivations: number;
  averageSessionDuration: number;
  mostActiveNodes: Array<{ nodeId: string; count: number }>;
  activationHeatmap: Record<string, number>;
  timeDistribution: Record<string, number>; // Hour of day distribution
  layerDistribution: Record<string, number>;
  activationPatterns: Record<string, number>;
}

class NodeActivationLogger {
  private events: NodeActivationEvent[] = [];
  private sequences: ActivationSequence[] = [];
  private currentSequence: ActivationSequence | null = null;
  private sessionId: string;
  private isEnabled: boolean = true;
  private maxEvents: number = 1000; // Prevent memory overflow
  private sequenceTimeout: number = 5000; // 5 seconds between sequences

  constructor() {
    this.sessionId = this.generateSessionId();
    this.initializeLogger();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeLogger(): void {
    // Node Activation Logger initialized
    
    // Log system info
    this.logSystemInfo();
    
    // Set up periodic analytics logging
    setInterval(() => {
      if (this.events.length > 0) {
        this.logPeriodicAnalytics();
      }
    }, 30000); // Every 30 seconds
  }

  private logSystemInfo(): void {
    // System info collection disabled for security
  }

  /**
   * Log a node activation event
   */
  public logActivation(event: Omit<NodeActivationEvent, 'id' | 'timestamp' | 'sessionId'>): void {
    if (!this.isEnabled) return;

    const activationEvent: NodeActivationEvent = {
      ...event,
      id: this.generateEventId(),
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userAgent: navigator.userAgent
    };

    // Add to events array
    this.events.push(activationEvent);

    // Maintain max events limit
    if (this.events.length > this.maxEvents) {
      this.events.shift();
    }

    // Handle sequence tracking
    this.handleSequenceTracking(activationEvent);

    // Log the event
    this.logEvent(activationEvent);
  }

  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  }

  private handleSequenceTracking(event: NodeActivationEvent): void {
    const now = Date.now();

    // Start new sequence if none exists or timeout exceeded
    if (!this.currentSequence || (now - this.getLastEventTime()) > this.sequenceTimeout) {
      this.startNewSequence(event);
    } else {
      // Add to current sequence
      this.currentSequence.events.push(event);
      this.updateSequenceMetrics();
    }
  }

  private startNewSequence(event: NodeActivationEvent): void {
    // End current sequence if exists
    if (this.currentSequence) {
      this.endCurrentSequence();
    }

    // Start new sequence
    this.currentSequence = {
      sequenceId: `seq_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      startTime: event.timestamp,
      events: [event],
      totalNodes: 0,
      activatedNodes: 0,
      deactivatedNodes: 0,
      averageActivationTime: 0,
      activationPattern: 'linear'
    };

    console.log(`🎯 New activation sequence started: ${this.currentSequence.sequenceId}`);
  }

  private endCurrentSequence(): void {
    if (!this.currentSequence) return;

    this.currentSequence.endTime = Date.now();
    this.updateSequenceMetrics();
    this.analyzeActivationPattern();
    
    this.sequences.push(this.currentSequence);
    
    console.log(`✅ Sequence completed:`, {
      sequenceId: this.currentSequence.sequenceId,
      duration: this.currentSequence.endTime - this.currentSequence.startTime,
      events: this.currentSequence.events.length,
      pattern: this.currentSequence.activationPattern
    });

    this.currentSequence = null;
  }

  private updateSequenceMetrics(): void {
    if (!this.currentSequence) return;

    const events = this.currentSequence.events;
    this.currentSequence.totalNodes = new Set(events.map(e => e.nodeId)).size;
    this.currentSequence.activatedNodes = events.filter(e => e.newState).length;
    this.currentSequence.deactivatedNodes = events.filter(e => !e.newState).length;
    
    if (events.length > 1) {
      const durations = events.slice(1).map((e, i) => e.timestamp - events[i].timestamp);
      this.currentSequence.averageActivationTime = durations.reduce((a, b) => a + b, 0) / durations.length;
    }
  }

  private analyzeActivationPattern(): void {
    if (!this.currentSequence || this.currentSequence.events.length < 3) return;

    const events = this.currentSequence.events;
    const coordinates = events.filter(e => e.coordinates).map(e => e.coordinates!);
    
    if (coordinates.length < 3) {
      this.currentSequence.activationPattern = 'random';
      return;
    }

    // Analyze spatial patterns
    const distances = [];
    for (let i = 1; i < coordinates.length; i++) {
      const dist = Math.sqrt(
        Math.pow(coordinates[i].x - coordinates[i-1].x, 2) +
        Math.pow(coordinates[i].y - coordinates[i-1].y, 2)
      );
      distances.push(dist);
    }

    const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
    const variance = distances.reduce((sum, dist) => sum + Math.pow(dist - avgDistance, 2), 0) / distances.length;

    // Determine pattern based on spatial analysis
    if (variance < avgDistance * 0.3) {
      this.currentSequence.activationPattern = 'cluster';
    } else if (this.detectCascadePattern(events)) {
      this.currentSequence.activationPattern = 'cascade';
    } else if (this.detectLinearPattern(coordinates)) {
      this.currentSequence.activationPattern = 'linear';
    } else {
      this.currentSequence.activationPattern = 'random';
    }
  }

  private detectCascadePattern(events: NodeActivationEvent[]): boolean {
    return events.some(e => e.activationType === 'cascade' || e.parentNodeId);
  }

  private detectLinearPattern(coordinates: Array<{ x: number; y: number }>): boolean {
    if (coordinates.length < 3) return false;

    // Check if points roughly follow a line
    const slopes = [];
    for (let i = 1; i < coordinates.length - 1; i++) {
      const slope1 = (coordinates[i].y - coordinates[i-1].y) / (coordinates[i].x - coordinates[i-1].x);
      const slope2 = (coordinates[i+1].y - coordinates[i].y) / (coordinates[i+1].x - coordinates[i].x);
      slopes.push(Math.abs(slope1 - slope2));
    }

    const avgSlopeDiff = slopes.reduce((a, b) => a + b, 0) / slopes.length;
    return avgSlopeDiff < 0.5; // Threshold for linear pattern
  }

  private getLastEventTime(): number {
    if (!this.currentSequence || this.currentSequence.events.length === 0) {
      return 0;
    }
    return this.currentSequence.events[this.currentSequence.events.length - 1].timestamp;
  }

  private logEvent(event: NodeActivationEvent): void {
    const logStyle = event.newState ? 
      'color: #10B981; font-weight: bold;' : 
      'color: #EF4444; font-weight: bold;';

    console.log(
      `%c🔘 Node ${event.newState ? 'ACTIVATED' : 'DEACTIVATED'}`,
      logStyle,
      {
        node: `${event.nodeName} (${event.nodeId})`,
        layer: event.layerName || event.layerId,
        type: event.activationType,
        coordinates: event.coordinates,
        modifiers: event.modifierKeys,
        timestamp: new Date(event.timestamp).toISOString(),
        sequenceId: this.currentSequence?.sequenceId
      }
    );
  }

  /**
   * Get current analytics
   */
  public getAnalytics(): ActivationAnalytics {
    const analytics: ActivationAnalytics = {
      totalActivations: this.events.filter(e => e.newState).length,
      totalDeactivations: this.events.filter(e => !e.newState).length,
      averageSessionDuration: this.calculateAverageSessionDuration(),
      mostActiveNodes: this.getMostActiveNodes(),
      activationHeatmap: this.getActivationHeatmap(),
      timeDistribution: this.getTimeDistribution(),
      layerDistribution: this.getLayerDistribution(),
      activationPatterns: this.getActivationPatterns()
    };

    return analytics;
  }

  private calculateAverageSessionDuration(): number {
    if (this.sequences.length === 0) return 0;
    
    const durations = this.sequences
      .filter(s => s.endTime)
      .map(s => s.endTime! - s.startTime);
    
    return durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  }

  private getMostActiveNodes(): Array<{ nodeId: string; count: number }> {
    const nodeCounts: Record<string, number> = {};
    
    this.events.forEach(event => {
      nodeCounts[event.nodeId] = (nodeCounts[event.nodeId] || 0) + 1;
    });

    return Object.entries(nodeCounts)
      .map(([nodeId, count]) => ({ nodeId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private getActivationHeatmap(): Record<string, number> {
    const heatmap: Record<string, number> = {};
    
    this.events.forEach(event => {
      if (event.coordinates) {
        const key = `${Math.floor(event.coordinates.x / 50)},${Math.floor(event.coordinates.y / 50)}`;
        heatmap[key] = (heatmap[key] || 0) + 1;
      }
    });

    return heatmap;
  }

  private getTimeDistribution(): Record<string, number> {
    const distribution: Record<string, number> = {};
    
    this.events.forEach(event => {
      const hour = new Date(event.timestamp).getHours();
      distribution[hour.toString()] = (distribution[hour.toString()] || 0) + 1;
    });

    return distribution;
  }

  private getLayerDistribution(): Record<string, number> {
    const distribution: Record<string, number> = {};
    
    this.events.forEach(event => {
      const layerKey = event.layerName || event.layerId.toString();
      distribution[layerKey] = (distribution[layerKey] || 0) + 1;
    });

    return distribution;
  }

  private getActivationPatterns(): Record<string, number> {
    const patterns: Record<string, number> = {};
    
    this.sequences.forEach(sequence => {
      patterns[sequence.activationPattern] = (patterns[sequence.activationPattern] || 0) + 1;
    });

    return patterns;
  }

  private logPeriodicAnalytics(): void {
    // Periodic analytics report generated (details not logged for security)
  }

  /**
   * Export logs for analysis
   */
  public exportLogs(): { events: NodeActivationEvent[]; sequences: ActivationSequence[]; analytics: ActivationAnalytics } {
    return {
      events: [...this.events],
      sequences: [...this.sequences],
      analytics: this.getAnalytics()
    };
  }

  /**
   * Clear all logs
   */
  public clearLogs(): void {
    this.events = [];
    this.sequences = [];
    this.currentSequence = null;
    console.log('🗑️ All activation logs cleared');
  }

  /**
   * Enable/disable logging
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    console.log(`🔍 Node activation logging ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Get current session info
   */
  public getSessionInfo(): { sessionId: string; startTime: number; eventCount: number; sequenceCount: number } {
    return {
      sessionId: this.sessionId,
      startTime: this.events[0]?.timestamp || Date.now(),
      eventCount: this.events.length,
      sequenceCount: this.sequences.length
    };
  }
}

// Create singleton instance
export const nodeActivationLogger = new NodeActivationLogger();

// Export types and logger
export default nodeActivationLogger;
