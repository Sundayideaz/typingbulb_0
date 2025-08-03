import React from 'react';
import { X, FileText, Copy, Download } from 'lucide-react';
import { NetworkState, Project } from '../../../../../types';

interface PromptGenerationPanelProps {
  onClose: () => void;
  networkState: NetworkState | null;
  currentProject: Project | null;
}

/**
 * PromptGenerationPanel - Prompt Generation and Management
 * 
 * Generates prompts based on network state for AI interactions
 * Provides templates and customization options
 */
export const PromptGenerationPanel: React.FC<PromptGenerationPanelProps> = ({
  onClose,
  networkState,
  currentProject,
}) => {
  const [selectedTemplate, setSelectedTemplate] = React.useState('analysis');
  const [generatedPrompt, setGeneratedPrompt] = React.useState('');
  const [customPrompt, setCustomPrompt] = React.useState('');

  // Prompt templates
  const templates = {
    analysis: {
      name: 'Network Analysis',
      description: 'Analyze network structure and patterns',
      template: `Analyze this network structure:
- Nodes: {nodeCount}
- Connections: {connectionCount}  
- Active nodes: {activeNodes}
- Project: {projectName}

Please provide insights on:
1. Network connectivity patterns
2. Potential bottlenecks or clusters
3. Optimization opportunities
4. Key influential nodes`
    },
    optimization: {
      name: 'Optimization Suggestions',
      description: 'Get suggestions for network improvements',
      template: `Review this network for optimization opportunities:
- Current structure: {nodeCount} nodes, {connectionCount} connections
- Active elements: {activeNodes} nodes currently active
- Context: {projectName}

Suggest improvements for:
1. Connection efficiency
2. Node placement and clustering
3. Performance optimization
4. Scalability considerations`
    },
    insights: {
      name: 'Pattern Insights',
      description: 'Discover hidden patterns and relationships',
      template: `Examine this network for hidden patterns:
Network composition: {nodeCount} nodes with {connectionCount} connections
Active state: {activeNodes} nodes currently activated
Project context: {projectName}

Look for:
1. Emerging patterns or clusters
2. Unexpected relationships
3. Structural anomalies
4. Growth opportunities`
    },
    custom: {
      name: 'Custom Prompt',
      description: 'Create your own prompt template',
      template: ''
    }
  };

  // Generate prompt with network data
  const generatePrompt = React.useCallback(() => {
    if (!networkState) return '';

    const nodeCount = networkState.nodes?.length || 0;
    const connectionCount = networkState.connections?.length || 0;
    const activeNodes = networkState.nodes?.filter(n => n.activated)?.length || 0;
    const projectName = currentProject?.name || 'Unnamed Project';

    let template = templates[selectedTemplate as keyof typeof templates].template;
    
    if (selectedTemplate === 'custom') {
      template = customPrompt;
    }

    return template
      .replace(/{nodeCount}/g, nodeCount.toString())
      .replace(/{connectionCount}/g, connectionCount.toString())
      .replace(/{activeNodes}/g, activeNodes.toString())
      .replace(/{projectName}/g, projectName);
  }, [networkState, currentProject, selectedTemplate, customPrompt]);

  // Update generated prompt when template or data changes
  React.useEffect(() => {
    setGeneratedPrompt(generatePrompt());
  }, [generatePrompt]);

  // Copy to clipboard
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      // You could add a toast notification here
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  // Download as file
  const downloadPrompt = () => {
    const blob = new Blob([generatedPrompt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `network-prompt-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <FileText className="text-green-600 dark:text-green-400" size={20} />
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">Prompt Generator</h3>
        </div>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <X size={20} />
        </button>
      </div>

      {/* Template Selection */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Select Template:
        </label>
        <select
          value={selectedTemplate}
          onChange={(e) => setSelectedTemplate(e.target.value)}
          className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
        >
          {Object.entries(templates).map(([key, template]) => (
            <option key={key} value={key}>
              {template.name}
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {templates[selectedTemplate as keyof typeof templates].description}
        </p>
      </div>

      {/* Custom Prompt Input (when custom template selected) */}
      {selectedTemplate === 'custom' && (
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Custom Template:
          </label>
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Enter your custom prompt template. Use {nodeCount}, {connectionCount}, {activeNodes}, {projectName} as placeholders."
            className="w-full h-32 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 resize-none"
          />
        </div>
      )}

      {/* Generated Prompt */}
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Generated Prompt:
            </label>
            <div className="flex space-x-2">
              <button
                onClick={copyToClipboard}
                className="flex items-center space-x-1 px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800"
                title="Copy to clipboard"
              >
                <Copy size={12} />
                <span>Copy</span>
              </button>
              <button
                onClick={downloadPrompt}
                className="flex items-center space-x-1 px-2 py-1 text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800"
                title="Download as file"
              >
                <Download size={12} />
                <span>Download</span>
              </button>
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 min-h-[200px]">
            <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 font-mono">
              {generatedPrompt || 'Select a template to generate a prompt...'}
            </pre>
          </div>
        </div>
      </div>

      {/* Network Stats Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
        <div className="text-xs text-gray-600 dark:text-gray-400">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="font-semibold text-blue-600 dark:text-blue-400">
                {networkState?.nodes?.length || 0}
              </div>
              <div>Nodes</div>
            </div>
            <div>
              <div className="font-semibold text-green-600 dark:text-green-400">
                {networkState?.connections?.length || 0}
              </div>
              <div>Connections</div>
            </div>
            <div>
              <div className="font-semibold text-orange-600 dark:text-orange-400">
                {networkState?.nodes?.filter(n => n.activated)?.length || 0}
              </div>
              <div>Active</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
