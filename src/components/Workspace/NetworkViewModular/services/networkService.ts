// Network Service - Handles network operations and data management

import { 
  NetworkNode, 
  NetworkConnection, 
  NetworkData,
  NetworkStats,
  ActivationResult,
  SearchResult
} from '../types/networkView.types';

class NetworkService {
  private networkData: NetworkData | null = null;
  private activeNodes: Set<string> = new Set();
  private highlightedNodes: Set<string> = new Set();

  /**
   * Initialize network with data
   */
  async initializeNetwork(data: NetworkData): Promise<void> {
    this.networkData = data;
    this.activeNodes.clear();
    this.highlightedNodes.clear();
  }

  /**
   * Activate nodes by keyword
   */
  async activateByKeyword(keyword: string): Promise<ActivationResult> {
    if (!this.networkData) {
      throw new Error('Network not initialized');
    }

    const startTime = Date.now();
    const activatedNodes: NetworkNode[] = [];
    const activatedConnections: NetworkConnection[] = [];

    try {
      // Search for matching companies
      const matchingCompanies = this.networkData.nodes.filter(node => 
        node.type === 'company' && 
        this.matchesKeyword(node, keyword)
      );

      // Search for matching sectors
      const matchingSectors = this.networkData.nodes.filter(node => 
        node.type === 'sector' && 
        this.matchesKeyword(node, keyword)
      );

      // Activate matching nodes
      [...matchingCompanies, ...matchingSectors].forEach(node => {
        this.activeNodes.add(node.id);
        activatedNodes.push(node);
      });

      // Activate related connections
      const relatedConnections = this.networkData.connections.filter(conn =>
        this.activeNodes.has(conn.source) || this.activeNodes.has(conn.target)
      );

      relatedConnections.forEach(conn => {
        activatedConnections.push(conn);
      });

      // If no direct matches, try fuzzy search
      if (activatedNodes.length === 0) {
        const fuzzyMatches = this.performFuzzySearch(keyword);
        fuzzyMatches.forEach(node => {
          this.activeNodes.add(node.id);
          activatedNodes.push(node);
        });
      }

      // Activate peer companies in same sectors
      const activatedSectors = activatedNodes
        .filter(node => node.type === 'sector')
        .map(node => node.id);

      if (activatedSectors.length > 0) {
        const peerCompanies = this.networkData.nodes.filter(node =>
          node.type === 'company' && 
          node.sector && 
          activatedSectors.includes(node.sector)
        );

        peerCompanies.forEach(node => {
          this.activeNodes.add(node.id);
          if (!activatedNodes.find(n => n.id === node.id)) {
            activatedNodes.push(node);
          }
        });
      }

      const endTime = Date.now();

      return {
        success: true,
        keyword,
        activatedNodes,
        activatedConnections,
        stats: {
          totalActivated: activatedNodes.length,
          companiesActivated: activatedNodes.filter(n => n.type === 'company').length,
          sectorsActivated: activatedNodes.filter(n => n.type === 'sector').length,
          connectionsActivated: activatedConnections.length,
          processingTime: endTime - startTime,
        },
      };
    } catch (error) {
      return {
        success: false,
        keyword,
        activatedNodes: [],
        activatedConnections: [],
        error: error instanceof Error ? error.message : 'Unknown error',
        stats: {
          totalActivated: 0,
          companiesActivated: 0,
          sectorsActivated: 0,
          connectionsActivated: 0,
          processingTime: Date.now() - startTime,
        },
      };
    }
  }

  /**
   * Search network nodes
   */
  async searchNodes(query: string, filters?: {
    types?: string[];
    sectors?: string[];
    minConnections?: number;
  }): Promise<SearchResult[]> {
    if (!this.networkData) {
      return [];
    }

    let results = this.networkData.nodes.filter(node => {
      // Text matching
      const matchesQuery = query.length < 2 || 
        node.name.toLowerCase().includes(query.toLowerCase()) ||
        node.description?.toLowerCase().includes(query.toLowerCase()) ||
        node.tags?.some(tag => tag.toLowerCase().includes(query.toLowerCase()));

      // Type filtering
      const matchesType = !filters?.types || filters.types.includes(node.type);

      // Sector filtering
      const matchesSector = !filters?.sectors || 
        (node.sector && filters.sectors.includes(node.sector));

      // Connection count filtering
      const connectionCount = this.getNodeConnectionCount(node.id);
      const matchesConnections = !filters?.minConnections || 
        connectionCount >= filters.minConnections;

      return matchesQuery && matchesType && matchesSector && matchesConnections;
    });

    // Calculate relevance scores
    const scoredResults = results.map(node => ({
      node,
      relevance: this.calculateRelevanceScore(node, query),
      connectionCount: this.getNodeConnectionCount(node.id),
    }));

    // Sort by relevance
    scoredResults.sort((a, b) => b.relevance - a.relevance);

    return scoredResults.map(result => ({
      id: result.node.id,
      name: result.node.name,
      type: result.node.type,
      sector: result.node.sector,
      relevance: result.relevance,
      connectionCount: result.connectionCount,
      isActive: this.activeNodes.has(result.node.id),
      isHighlighted: this.highlightedNodes.has(result.node.id),
    }));
  }

  /**
   * Get network statistics
   */
  getNetworkStats(): NetworkStats {
    if (!this.networkData) {
      return {
        totalNodes: 0,
        totalConnections: 0,
        activeNodes: 0,
        companiesCount: 0,
        sectorsCount: 0,
        averageConnections: 0,
        networkDensity: 0,
        clusteringCoefficient: 0,
      };
    }

    const totalNodes = this.networkData.nodes.length;
    const totalConnections = this.networkData.connections.length;
    const companiesCount = this.networkData.nodes.filter(n => n.type === 'company').length;
    const sectorsCount = this.networkData.nodes.filter(n => n.type === 'sector').length;
    const averageConnections = totalNodes > 0 ? totalConnections / totalNodes : 0;
    const networkDensity = totalNodes > 1 ? 
      (2 * totalConnections) / (totalNodes * (totalNodes - 1)) : 0;

    return {
      totalNodes,
      totalConnections,
      activeNodes: this.activeNodes.size,
      companiesCount,
      sectorsCount,
      averageConnections,
      networkDensity,
      clusteringCoefficient: this.calculateClusteringCoefficient(),
    };
  }

  /**
   * Get node details
   */
  getNodeDetails(nodeId: string): NetworkNode | null {
    if (!this.networkData) return null;
    return this.networkData.nodes.find(node => node.id === nodeId) || null;
  }

  /**
   * Get node connections
   */
  getNodeConnections(nodeId: string): NetworkConnection[] {
    if (!this.networkData) return [];
    
    return this.networkData.connections.filter(conn =>
      conn.source === nodeId || conn.target === nodeId
    );
  }

  /**
   * Get connected nodes
   */
  getConnectedNodes(nodeId: string): NetworkNode[] {
    if (!this.networkData) return [];

    const connections = this.getNodeConnections(nodeId);
    const connectedNodeIds = connections.map(conn =>
      conn.source === nodeId ? conn.target : conn.source
    );

    return this.networkData.nodes.filter(node =>
      connectedNodeIds.includes(node.id)
    );
  }

  /**
   * Highlight nodes
   */
  highlightNodes(nodeIds: string[]): void {
    this.highlightedNodes.clear();
    nodeIds.forEach(id => this.highlightedNodes.add(id));
  }

  /**
   * Clear all activations
   */
  clearActivations(): void {
    this.activeNodes.clear();
    this.highlightedNodes.clear();
  }

  /**
   * Get active nodes
   */
  getActiveNodes(): NetworkNode[] {
    if (!this.networkData) return [];
    
    return this.networkData.nodes.filter(node =>
      this.activeNodes.has(node.id)
    );
  }

  /**
   * Get highlighted nodes
   */
  getHighlightedNodes(): NetworkNode[] {
    if (!this.networkData) return [];
    
    return this.networkData.nodes.filter(node =>
      this.highlightedNodes.has(node.id)
    );
  }

  /**
   * Export network data
   */
  exportNetworkData(format: 'json' | 'csv' | 'graphml'): string {
    if (!this.networkData) {
      throw new Error('No network data to export');
    }

    switch (format) {
      case 'json':
        return JSON.stringify(this.networkData, null, 2);
      
      case 'csv':
        return this.exportToCSV();
      
      case 'graphml':
        return this.exportToGraphML();
      
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  /**
   * Private helper methods
   */

  private matchesKeyword(node: NetworkNode, keyword: string): boolean {
    const searchText = keyword.toLowerCase();
    
    return (
      node.name.toLowerCase().includes(searchText) ||
      node.description?.toLowerCase().includes(searchText) ||
      node.sector?.toLowerCase().includes(searchText) ||
      node.tags?.some(tag => tag.toLowerCase().includes(searchText)) ||
      false
    );
  }

  private performFuzzySearch(keyword: string): NetworkNode[] {
    if (!this.networkData) return [];

    // Simple fuzzy search implementation
    const threshold = 0.6;
    const results: { node: NetworkNode; score: number }[] = [];

    this.networkData.nodes.forEach(node => {
      const score = this.calculateSimilarity(keyword.toLowerCase(), node.name.toLowerCase());
      if (score >= threshold) {
        results.push({ node, score });
      }
    });

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, 10).map(r => r.node);
  }

  private calculateSimilarity(str1: string, str2: string): number {
    // Levenshtein distance-based similarity
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + indicator
        );
      }
    }

    const distance = matrix[str2.length][str1.length];
    const maxLength = Math.max(str1.length, str2.length);
    return maxLength === 0 ? 1 : 1 - distance / maxLength;
  }

  private calculateRelevanceScore(node: NetworkNode, query: string): number {
    let score = 0;
    const queryLower = query.toLowerCase();

    // Exact name match
    if (node.name.toLowerCase() === queryLower) score += 1.0;
    
    // Name contains query
    else if (node.name.toLowerCase().includes(queryLower)) score += 0.8;
    
    // Description contains query
    if (node.description?.toLowerCase().includes(queryLower)) score += 0.6;
    
    // Sector matches
    if (node.sector?.toLowerCase().includes(queryLower)) score += 0.4;
    
    // Tags match
    if (node.tags?.some(tag => tag.toLowerCase().includes(queryLower))) score += 0.3;

    // Connection count bonus
    const connectionCount = this.getNodeConnectionCount(node.id);
    score += Math.min(connectionCount / 10, 0.2);

    return score;
  }

  private getNodeConnectionCount(nodeId: string): number {
    if (!this.networkData) return 0;
    
    return this.networkData.connections.filter(conn =>
      conn.source === nodeId || conn.target === nodeId
    ).length;
  }

  private calculateClusteringCoefficient(): number {
    if (!this.networkData || this.networkData.nodes.length < 3) return 0;

    let totalCoefficient = 0;
    let nodeCount = 0;

    this.networkData.nodes.forEach(node => {
      const neighbors = this.getConnectedNodes(node.id);
      if (neighbors.length < 2) return;

      let neighborConnections = 0;
      for (let i = 0; i < neighbors.length; i++) {
        for (let j = i + 1; j < neighbors.length; j++) {
          const connection = this.networkData!.connections.find(conn =>
            (conn.source === neighbors[i].id && conn.target === neighbors[j].id) ||
            (conn.source === neighbors[j].id && conn.target === neighbors[i].id)
          );
          if (connection) neighborConnections++;
        }
      }

      const possibleConnections = (neighbors.length * (neighbors.length - 1)) / 2;
      const coefficient = possibleConnections > 0 ? neighborConnections / possibleConnections : 0;
      
      totalCoefficient += coefficient;
      nodeCount++;
    });

    return nodeCount > 0 ? totalCoefficient / nodeCount : 0;
  }

  private exportToCSV(): string {
    if (!this.networkData) return '';

    const nodesCsv = [
      'id,name,type,sector,description',
      ...this.networkData.nodes.map(node =>
        `"${node.id}","${node.name}","${node.type}","${node.sector || ''}","${node.description || ''}"`
      )
    ].join('\n');

    const connectionsCsv = [
      'source,target,weight,type',
      ...this.networkData.connections.map(conn =>
        `"${conn.source}","${conn.target}",${conn.weight || 1},"${conn.type || 'default'}"`
      )
    ].join('\n');

    return `NODES:\n${nodesCsv}\n\nCONNECTIONS:\n${connectionsCsv}`;
  }

  private exportToGraphML(): string {
    if (!this.networkData) return '';

    const nodes = this.networkData.nodes.map(node => `
    <node id="${node.id}">
      <data key="name">${node.name}</data>
      <data key="type">${node.type}</data>
      <data key="sector">${node.sector || ''}</data>
    </node>`).join('');

    const edges = this.networkData.connections.map((conn, index) => `
    <edge id="e${index}" source="${conn.source}" target="${conn.target}">
      <data key="weight">${conn.weight || 1}</data>
    </edge>`).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<graphml xmlns="http://graphml.graphdrawing.org/xmlns">
  <key id="name" for="node" attr.name="name" attr.type="string"/>
  <key id="type" for="node" attr.name="type" attr.type="string"/>
  <key id="sector" for="node" attr.name="sector" attr.type="string"/>
  <key id="weight" for="edge" attr.name="weight" attr.type="double"/>
  <graph id="network" edgedefault="undirected">
    ${nodes}
    ${edges}
  </graph>
</graphml>`;
  }
}

// Export singleton instance
export const networkService = new NetworkService();
export default networkService;
