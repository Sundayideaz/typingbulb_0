import React from 'react';
import { BookOpen, Info, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';

const IntegrationGuide: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-3 mb-4">
        <div className="p-2 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg">
          <BookOpen className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">User Guide</h2>
          <p className="text-slate-600 dark:text-slate-400">How to use Typing Bulb effectively</p>
        </div>
      </div>

      {/* Important Notice */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-blue-800 dark:text-blue-300 mb-2">Important Update</h3>
            <p className="text-blue-700 dark:text-blue-400">
              We've streamlined the application by focusing on the core management interfaces. The Keyword Tags and Spreadsheet interfaces have been temporarily removed while we improve their reliability and integration.
            </p>
          </div>
        </div>
      </div>

      {/* Core Management Tools */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Core Management Tools</h3>
        </div>
        
        <div className="p-4 space-y-4">
          <div className="flex items-start space-x-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg">
            <div className="p-2 bg-green-100 dark:bg-green-800/30 rounded-full">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h4 className="font-medium text-green-800 dark:text-green-300 mb-1">Nodes Manager</h4>
              <p className="text-green-700 dark:text-green-400 text-sm mb-2">
                Create and manage the processing units of your neural network.
              </p>
              <ul className="text-green-700 dark:text-green-400 text-sm space-y-1">
                <li>• Create nodes with descriptive names</li>
                <li>• Assign keywords that will trigger node activation</li>
                <li>• Organize nodes into layers (Input, Hidden, Output)</li>
                <li>• Add descriptions to document node functionality</li>
              </ul>
              <button 
                onClick={() => window.location.hash = '#/nodes'}
                className="mt-3 flex items-center text-sm text-green-700 dark:text-green-400 font-medium hover:text-green-800 dark:hover:text-green-300"
              >
                Go to Nodes Manager
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>

          <div className="flex items-start space-x-4 p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/30 rounded-lg">
            <div className="p-2 bg-purple-100 dark:bg-purple-800/30 rounded-full">
              <CheckCircle className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h4 className="font-medium text-purple-800 dark:text-purple-300 mb-1">Connections Manager</h4>
              <p className="text-purple-700 dark:text-purple-400 text-sm mb-2">
                Define how data flows between nodes in your network.
              </p>
              <ul className="text-purple-700 dark:text-purple-400 text-sm space-y-1">
                <li>• Connect nodes to create data pathways</li>
                <li>• Set connection weights to control influence</li>
                <li>• Visualize data flow between layers</li>
                <li>• Create complex network topologies</li>
              </ul>
              <button 
                onClick={() => window.location.hash = '#/connections'}
                className="mt-3 flex items-center text-sm text-purple-700 dark:text-purple-400 font-medium hover:text-purple-800 dark:hover:text-purple-300"
              >
                Go to Connections Manager
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>

          <div className="flex items-start space-x-4 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800/30 rounded-lg">
            <div className="p-2 bg-orange-100 dark:bg-orange-800/30 rounded-full">
              <CheckCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h4 className="font-medium text-orange-800 dark:text-orange-300 mb-1">Scenarios Manager</h4>
              <p className="text-orange-700 dark:text-orange-400 text-sm mb-2">
                Create test scenarios to validate network behavior.
              </p>
              <ul className="text-orange-700 dark:text-orange-400 text-sm space-y-1">
                <li>• Define sets of keywords to activate together</li>
                <li>• Specify expected node activations</li>
                <li>• Test complex network behaviors</li>
                <li>• Document use cases and expected outcomes</li>
              </ul>
              <button 
                onClick={() => window.location.hash = '#/scenarios'}
                className="mt-3 flex items-center text-sm text-orange-700 dark:text-orange-400 font-medium hover:text-orange-800 dark:hover:text-orange-300"
              >
                Go to Scenarios Manager
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Visualization and Testing */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Visualization and Testing</h3>
        </div>
        
        <div className="p-4 space-y-4">
          <div className="flex items-start space-x-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg">
            <div className="p-2 bg-blue-100 dark:bg-blue-800/30 rounded-full">
              <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-1">Network View</h4>
              <p className="text-blue-700 dark:text-blue-400 text-sm mb-2">
                Visualize and interact with your neural network in real-time.
              </p>
              <ul className="text-blue-700 dark:text-blue-400 text-sm space-y-1">
                <li>• See nodes and connections visually</li>
                <li>• Activate nodes with keywords</li>
                <li>• Watch data flow through the network</li>
                <li>• Use fullscreen mode for presentations</li>
              </ul>
              <button 
                onClick={() => window.location.hash = '#/network'}
                className="mt-3 flex items-center text-sm text-blue-700 dark:text-blue-400 font-medium hover:text-blue-800 dark:hover:text-blue-300"
              >
                Go to Network View
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>

          <div className="flex items-start space-x-4 p-4 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800/30 rounded-lg">
            <div className="p-2 bg-teal-100 dark:bg-teal-800/30 rounded-full">
              <CheckCircle className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <h4 className="font-medium text-teal-800 dark:text-teal-300 mb-1">Testing Suite</h4>
              <p className="text-teal-700 dark:text-teal-400 text-sm mb-2">
                Run tests to validate your network's behavior.
              </p>
              <ul className="text-teal-700 dark:text-teal-400 text-sm space-y-1">
                <li>• Run predefined scenarios</li>
                <li>• Test individual keywords</li>
                <li>• Verify expected node activations</li>
                <li>• Track test results and success rates</li>
              </ul>
              <button 
                onClick={() => window.location.hash = '#/testing'}
                className="mt-3 flex items-center text-sm text-teal-700 dark:text-teal-400 font-medium hover:text-teal-800 dark:hover:text-teal-300"
              >
                Go to Testing Suite
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Removed Features Notice */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/30 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-yellow-800 dark:text-yellow-300 mb-2">Temporarily Removed Features</h3>
            <p className="text-yellow-700 dark:text-yellow-400 mb-2">
              The following features have been temporarily removed while we improve their reliability:
            </p>
            <ul className="text-yellow-700 dark:text-yellow-400 space-y-1">
              <li>• <strong>Keyword Tags Manager</strong> - Will return with improved tag management and synchronization</li>
              <li>• <strong>Spreadsheet Interface</strong> - Being redesigned for better data integrity and performance</li>
            </ul>
            <p className="text-yellow-700 dark:text-yellow-400 mt-2">
              Please use the core Node, Connection, and Scenario managers in the meantime. We apologize for any inconvenience.
            </p>
          </div>
        </div>
      </div>

      {/* Best Practices */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Best Practices</h3>
        </div>
        
        <div className="p-4">
          <ul className="space-y-3 text-slate-700 dark:text-slate-300">
            <li className="flex items-start space-x-2">
              <ArrowRight className="w-4 h-4 mt-1 text-blue-500 dark:text-blue-400 flex-shrink-0" />
              <span><strong>Layer Organization:</strong> Use Input Layer (0) for data entry, Hidden Layers (1-2) for processing, and Output Layer (3) for results.</span>
            </li>
            <li className="flex items-start space-x-2">
              <ArrowRight className="w-4 h-4 mt-1 text-blue-500 dark:text-blue-400 flex-shrink-0" />
              <span><strong>Meaningful Keywords:</strong> Assign relevant keywords to nodes that accurately represent their function.</span>
            </li>
            <li className="flex items-start space-x-2">
              <ArrowRight className="w-4 h-4 mt-1 text-blue-500 dark:text-blue-400 flex-shrink-0" />
              <span><strong>Connection Weights:</strong> Use higher weights (0.7-1.0) for strong relationships and lower weights (0.3-0.6) for weaker ones.</span>
            </li>
            <li className="flex items-start space-x-2">
              <ArrowRight className="w-4 h-4 mt-1 text-blue-500 dark:text-blue-400 flex-shrink-0" />
              <span><strong>Regular Testing:</strong> Create scenarios to validate your network behaves as expected.</span>
            </li>
            <li className="flex items-start space-x-2">
              <ArrowRight className="w-4 h-4 mt-1 text-blue-500 dark:text-blue-400 flex-shrink-0" />
              <span><strong>Backup Regularly:</strong> Export your projects and create checkpoints to prevent data loss.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default IntegrationGuide;