import React, { useState } from 'react';
import { BookOpen, Play, CheckCircle, ArrowRight, Lightbulb, Target, Link, Settings, Download, Upload, FileText } from 'lucide-react';

interface Tutorial {
  id: string;
  title: string;
  description: string;
  duration: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  steps: TutorialStep[];
  category: string;
}

interface TutorialStep {
  id: string;
  title: string;
  content: string;
  action?: string;
  completed?: boolean;
  codeExample?: string;
}

const TutorialInterface: React.FC = () => {
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [currentStep, setCurrentStep] = useState(0);

  const tutorials: Tutorial[] = [
    {
      id: 'getting-started',
      title: 'Getting Started with Typing Bulb',
      description: 'Learn the basics of neural network visualization and interaction',
      duration: '10 min',
      difficulty: 'beginner',
      category: 'Basics',
      steps: [
        {
          id: 'intro',
          title: 'Welcome to Typing Bulb',
          content: 'Typing Bulb is an interactive neural network visualization platform. You can create, visualize, and interact with neural networks through keywords and scenarios.',
          action: 'Continue to learn about the interface'
        },
        {
          id: 'interface',
          title: 'Understanding the Interface',
          content: 'The main interface consists of three sections: Workspace (projects and visualization), Management (configuration), and Tutorials (learning resources).',
          action: 'Navigate to the Workspace interface'
        },
        {
          id: 'projects',
          title: 'Working with Projects',
          content: 'Projects contain your neural networks. Each project has its own nodes, connections, and scenarios. You can create, import, export, and manage multiple projects.',
          action: 'Create your first project in the Workspace'
        },
        {
          id: 'keywords',
          title: 'Activating with Keywords',
          content: 'Type keywords in the Network View to activate relevant nodes. The network will highlight connections and show data flow in real-time.',
          action: 'Try typing "text" or "language" in the keyword input'
        },
        {
          id: 'scenarios',
          title: 'Running Scenarios',
          content: 'Scenarios are predefined test cases that activate multiple keywords in sequence. They help you understand how different inputs affect the network.',
          action: 'Select and run a scenario from the sidebar'
        }
      ]
    },
    {
      id: 'json-import',
      title: 'JSON Import Format Guide',
      description: 'Learn how to create and import neural network projects from JSON files',
      duration: '20 min',
      difficulty: 'intermediate',
      category: 'Import/Export',
      steps: [
        {
          id: 'import-overview',
          title: 'Understanding JSON Import',
          content: 'You can import complete neural network projects from JSON files. This allows you to share projects, backup your work, or create projects programmatically. The JSON format includes all project data: metadata, nodes, connections, and scenarios.',
          action: 'Learn about the required JSON structure'
        },
        {
          id: 'project-structure',
          title: 'Project Structure Overview',
          content: 'A Typing Bulb project JSON file contains several main sections: project metadata (name, description, dates), network state (nodes, connections, scenarios), and project settings. Each section has specific required and optional fields.',
          action: 'Examine the basic project structure',
          codeExample: `{
  "name": "My Neural Network Project",
  "description": "A custom neural network for text processing",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "lastModified": "2024-01-15T15:45:00.000Z",
  "networkState": {
    "nodes": [...],
    "connections": [...],
    "scenarios": [...],
    "activationHistory": [],
    "metrics": {...}
  },
  "settings": {
    "autoSave": true,
    "theme": "light",
    "visualizationMode": "standard",
    "defaultLayer": 0
  },
  "version": "1.0.0"
}`
        },
        {
          id: 'nodes-format',
          title: 'Defining Nodes',
          content: 'Nodes are the processing units of your neural network. Each node must have a unique ID, name, keywords array, layer number (0-3), position coordinates, and activation state. Keywords determine when the node activates during text processing.',
          action: 'Learn the node object structure',
          codeExample: `"nodes": [
  {
    "id": "input-1",
    "name": "Text Input",
    "keywords": ["text", "input", "word", "sentence"],
    "layer": 0,
    "x": 100,
    "y": 200,
    "activated": false,
    "activationStrength": 0,
    "description": "Processes incoming text data",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  {
    "id": "hidden-1",
    "name": "Language Processing",
    "keywords": ["language", "nlp", "grammar", "syntax"],
    "layer": 1,
    "x": 300,
    "y": 150,
    "activated": false,
    "activationStrength": 0,
    "description": "Analyzes language structure",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]`
        },
        {
          id: 'connections-format',
          title: 'Creating Connections',
          content: 'Connections define how data flows between nodes. Each connection links two nodes with a weight value (0.0 to 1.0) that determines the strength of the relationship. Connections typically flow from lower to higher layer numbers.',
          action: 'Understand connection object structure',
          codeExample: `"connections": [
  {
    "id": "conn-1",
    "fromNodeId": "input-1",
    "toNodeId": "hidden-1",
    "weight": 0.8,
    "activated": false,
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  {
    "id": "conn-2",
    "fromNodeId": "hidden-1",
    "toNodeId": "output-1",
    "weight": 0.9,
    "activated": false,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]`
        },
        {
          id: 'scenarios-format',
          title: 'Defining Scenarios',
          content: 'Scenarios are test cases that activate multiple keywords in sequence. They help validate network behavior and demonstrate specific use cases. Each scenario includes keywords to activate and optionally expected nodes that should respond.',
          action: 'Learn scenario object structure',
          codeExample: `"scenarios": [
  {
    "id": "scenario-1",
    "name": "Text Processing Pipeline",
    "description": "Tests the complete text processing workflow",
    "keywords": ["text", "language", "process", "output"],
    "expectedNodes": ["input-1", "hidden-1", "output-1"],
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  {
    "id": "scenario-2",
    "name": "Voice Recognition",
    "description": "Tests voice input processing",
    "keywords": ["voice", "audio", "speech", "recognition"],
    "expectedNodes": ["input-2", "hidden-2", "output-1"],
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]`
        },
        {
          id: 'layer-system',
          title: 'Understanding Layers',
          content: 'Neural networks in Typing Bulb use a 4-layer system: Input Layer (0) receives external data, Hidden Layer 1 (1) and Hidden Layer 2 (2) process information, and Output Layer (3) produces results. Data typically flows from lower to higher numbered layers.',
          action: 'Plan your layer architecture',
          codeExample: `// Layer Guidelines:
// Layer 0 (Input): Data entry points
//   - Text Input, Voice Input, Image Input
//   - Keywords: input-related terms

// Layer 1 (Hidden 1): Initial processing
//   - Pattern Recognition, Language Processing
//   - Keywords: processing-related terms

// Layer 2 (Hidden 2): Advanced analysis
//   - Semantic Understanding, Context Analysis
//   - Keywords: analysis-related terms

// Layer 3 (Output): Results and actions
//   - Response Generation, Decision Making
//   - Keywords: output-related terms`
        },
        {
          id: 'complete-example',
          title: 'Complete Project Example',
          content: 'Here\'s a complete, minimal project JSON that you can use as a template. This example creates a simple text processing network with input, processing, and output nodes, plus connections and a test scenario.',
          action: 'Copy and modify this template for your own projects',
          codeExample: `{
  "name": "Simple Text Processor",
  "description": "A basic neural network for text analysis",
  "networkState": {
    "nodes": [
      {
        "id": "text-input",
        "name": "Text Input",
        "keywords": ["text", "input", "word"],
        "layer": 0,
        "x": 100,
        "y": 200,
        "activated": false,
        "activationStrength": 0,
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "id": "processor",
        "name": "Text Processor",
        "keywords": ["process", "analyze", "parse"],
        "layer": 1,
        "x": 300,
        "y": 200,
        "activated": false,
        "activationStrength": 0,
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "id": "output",
        "name": "Result Output",
        "keywords": ["output", "result", "response"],
        "layer": 3,
        "x": 500,
        "y": 200,
        "activated": false,
        "activationStrength": 0,
        "createdAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "connections": [
      {
        "id": "input-to-processor",
        "fromNodeId": "text-input",
        "toNodeId": "processor",
        "weight": 0.8,
        "activated": false,
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "id": "processor-to-output",
        "fromNodeId": "processor",
        "toNodeId": "output",
        "weight": 0.9,
        "activated": false,
        "createdAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "scenarios": [
      {
        "id": "basic-test",
        "name": "Basic Text Processing",
        "description": "Tests basic text input and processing",
        "keywords": ["text", "process"],
        "expectedNodes": ["text-input", "processor", "output"],
        "createdAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "activationHistory": [],
    "metrics": {
      "totalActivations": 0,
      "averageActivationTime": 0,
      "mostActiveNodes": [],
      "connectionUtilization": 0,
      "layerDistribution": { "0": 1, "1": 1, "2": 0, "3": 1 }
    }
  },
  "settings": {
    "autoSave": true,
    "theme": "light",
    "visualizationMode": "standard",
    "defaultLayer": 0
  }
}`
        },
        {
          id: 'import-process',
          title: 'Importing Your Project',
          content: 'To import a project: 1) Save your JSON to a .json file, 2) Go to Workspace > Projects, 3) Click the "Import" button, 4) Select your JSON file. The system will validate the format and create a new project with "(Imported)" added to the name.',
          action: 'Try importing the example project JSON'
        },
        {
          id: 'validation-tips',
          title: 'Validation and Troubleshooting',
          content: 'Common import issues: 1) Missing required fields (id, name, layer for nodes), 2) Invalid layer numbers (must be 0-3), 3) Malformed JSON syntax, 4) Duplicate IDs, 5) Connections referencing non-existent nodes. Use a JSON validator to check syntax before importing.',
          action: 'Validate your JSON files before importing'
        }
      ]
    },
    {
      id: 'creating-nodes',
      title: 'Creating and Managing Nodes',
      description: 'Learn how to create custom nodes and organize them in layers',
      duration: '15 min',
      difficulty: 'beginner',
      category: 'Management',
      steps: [
        {
          id: 'node-basics',
          title: 'Understanding Nodes',
          content: 'Nodes are the processing units of your neural network. Each node belongs to a layer (Input, Hidden 1, Hidden 2, or Output) and responds to specific keywords.',
          action: 'Go to Management > Nodes'
        },
        {
          id: 'create-node',
          title: 'Creating a New Node',
          content: 'Click "Add Node" to create a new processing unit. Give it a descriptive name, assign keywords that will activate it, and choose the appropriate layer.',
          action: 'Create a node named "Emotion Detection" in Hidden Layer 1'
        },
        {
          id: 'keywords',
          title: 'Adding Keywords',
          content: 'Keywords determine when a node activates. Add multiple keywords separated by commas. Think about synonyms and related terms.',
          action: 'Add keywords like "emotion, feeling, sentiment, mood"'
        },
        {
          id: 'layers',
          title: 'Understanding Layers',
          content: 'Input Layer (0) receives external data, Hidden Layers (1-2) process information, and Output Layer (3) produces results. Data flows from lower to higher numbered layers.',
          action: 'Create nodes in different layers to see the flow'
        }
      ]
    },
    {
      id: 'connections',
      title: 'Building Network Connections',
      description: 'Connect nodes to create data flow pathways',
      duration: '12 min',
      difficulty: 'intermediate',
      category: 'Management',
      steps: [
        {
          id: 'connection-basics',
          title: 'Understanding Connections',
          content: 'Connections define how data flows between nodes. They have weights (0.0 to 1.0) that determine the strength of the relationship.',
          action: 'Go to Management > Connections'
        },
        {
          id: 'create-connection',
          title: 'Creating Connections',
          content: 'Select a source node (from) and target node (to), then set the connection weight. Higher weights indicate stronger relationships.',
          action: 'Connect an Input node to a Hidden Layer 1 node'
        },
        {
          id: 'weights',
          title: 'Setting Connection Weights',
          content: 'Weights between 0.7-1.0 are strong connections, 0.4-0.6 are moderate, and 0.1-0.3 are weak. Use weights to model real-world relationships.',
          action: 'Experiment with different weight values'
        },
        {
          id: 'flow',
          title: 'Visualizing Data Flow',
          content: 'When nodes activate, connections light up to show data flow. Active connections appear brighter and may show animated flow indicators.',
          action: 'Activate keywords to see connection flow'
        }
      ]
    },
    {
      id: 'scenarios',
      title: 'Creating Test Scenarios',
      description: 'Build scenarios to test and validate network behavior',
      duration: '18 min',
      difficulty: 'intermediate',
      category: 'Testing',
      steps: [
        {
          id: 'scenario-purpose',
          title: 'Why Use Scenarios?',
          content: 'Scenarios help you test specific network behaviors, validate expected outcomes, and demonstrate how your network processes different types of input.',
          action: 'Go to Management > Scenarios'
        },
        {
          id: 'create-scenario',
          title: 'Creating a Scenario',
          content: 'Give your scenario a descriptive name and description. Add keywords that represent a specific use case or input pattern.',
          action: 'Create a "Voice Command Processing" scenario'
        },
        {
          id: 'expected-nodes',
          title: 'Setting Expected Outcomes',
          content: 'Select which nodes you expect to activate when this scenario runs. This helps validate that your network behaves as intended.',
          action: 'Select nodes that should activate for voice processing'
        },
        {
          id: 'testing',
          title: 'Running and Testing',
          content: 'Use the Testing Suite in the Workspace to run scenarios and see if they produce expected results. This helps identify issues in your network design.',
          action: 'Go to Workspace > Testing to run your scenario'
        }
      ]
    }
  ];

  const categories = [...new Set(tutorials.map(t => t.category))];

  const difficultyColors = {
    beginner: 'bg-green-100 text-green-800',
    intermediate: 'bg-yellow-100 text-yellow-800',
    advanced: 'bg-red-100 text-red-800'
  };

  const categoryIcons = {
    'Basics': Lightbulb,
    'Management': Settings,
    'Testing': Target,
    'Import/Export': Upload,
    'Advanced': BookOpen
  };

  const handleStepComplete = (stepId: string) => {
    if (selectedTutorial) {
      const updatedTutorial = {
        ...selectedTutorial,
        steps: selectedTutorial.steps.map(step =>
          step.id === stepId ? { ...step, completed: true } : step
        )
      };
      setSelectedTutorial(updatedTutorial);
    }
  };

  const nextStep = () => {
    if (selectedTutorial && currentStep < selectedTutorial.steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      // Could add a toast notification here
    });
  };

  const downloadExample = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (selectedTutorial) {
    const currentStepData = selectedTutorial.steps[currentStep];
    const progress = ((currentStep + 1) / selectedTutorial.steps.length) * 100;

    return (
      <div className="h-full flex bg-gradient-to-br from-slate-50 to-slate-100">
        {/* Tutorial Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <button
                  onClick={() => setSelectedTutorial(null)}
                  className="text-blue-600 hover:text-blue-700 text-sm mb-2"
                >
                  ← Back to Tutorials
                </button>
                <h1 className="text-2xl font-bold text-slate-800">{selectedTutorial.title}</h1>
                <p className="text-slate-600 mt-1">{selectedTutorial.description}</p>
              </div>
              
              <div className="text-right">
                <div className="text-sm text-slate-600">
                  Step {currentStep + 1} of {selectedTutorial.steps.length}
                </div>
                <div className="w-32 h-2 bg-slate-200 rounded-full mt-2">
                  <div
                    className="h-2 bg-blue-600 rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white border border-slate-200 rounded-lg p-8">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    {currentStep + 1}
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">{currentStepData.title}</h2>
                </div>
                
                <div className="prose prose-slate max-w-none mb-8">
                  <p className="text-slate-700 leading-relaxed">{currentStepData.content}</p>
                </div>

                {/* Code Example */}
                {currentStepData.codeExample && (
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-slate-800">Code Example</h3>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => copyToClipboard(currentStepData.codeExample!)}
                          className="flex items-center space-x-2 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-sm transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Copy</span>
                        </button>
                        {selectedTutorial.id === 'json-import' && currentStepData.id === 'complete-example' && (
                          <button
                            onClick={() => downloadExample(currentStepData.codeExample!, 'example-project.json')}
                            className="flex items-center space-x-2 px-3 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded text-sm transition-colors"
                          >
                            <Download className="w-4 h-4" />
                            <span>Download</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm">
                      <code>{currentStepData.codeExample}</code>
                    </pre>
                  </div>
                )}
                
                {currentStepData.action && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <div className="flex items-center space-x-2">
                      <Target className="w-5 h-5 text-blue-600" />
                      <span className="font-medium text-blue-800">Action:</span>
                    </div>
                    <p className="text-blue-700 mt-1">{currentStepData.action}</p>
                  </div>
                )}
                
                <div className="flex items-center justify-between">
                  <button
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    className="flex items-center space-x-2 px-4 py-2 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <span>Previous</span>
                  </button>
                  
                  <button
                    onClick={() => handleStepComplete(currentStepData.id)}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Mark Complete</span>
                  </button>
                  
                  <button
                    onClick={nextStep}
                    disabled={currentStep === selectedTutorial.steps.length - 1}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Step Navigation */}
        <div className="w-80 bg-white/80 backdrop-blur-sm border-l border-slate-200 p-4 overflow-y-auto">
          <h3 className="font-semibold text-slate-800 mb-4">Tutorial Steps</h3>
          
          <div className="space-y-2">
            {selectedTutorial.steps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(index)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  index === currentStep
                    ? 'bg-blue-100 border border-blue-300'
                    : index < currentStep
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-slate-50 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium ${
                    step.completed
                      ? 'bg-green-600 text-white'
                      : index === currentStep
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-300 text-slate-600'
                  }`}>
                    {step.completed ? <CheckCircle className="w-4 h-4" /> : index + 1}
                  </div>
                  <span className="font-medium text-slate-800 text-sm">{step.title}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 p-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
              Tutorials & Learning
            </h1>
            <p className="text-slate-600 text-sm">Interactive guides to master neural network visualization</p>
          </div>
        </div>
      </div>

      {/* Tutorial Grid */}
      <div className="p-6 overflow-y-auto">
        {categories.map(category => {
          const categoryTutorials = tutorials.filter(t => t.category === category);
          const Icon = categoryIcons[category as keyof typeof categoryIcons] || BookOpen;
          
          return (
            <div key={category} className="mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <Icon className="w-5 h-5 text-slate-600" />
                <h2 className="text-xl font-bold text-slate-800">{category}</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryTutorials.map(tutorial => (
                  <div
                    key={tutorial.id}
                    className="bg-white border border-slate-200 rounded-lg p-6 hover:shadow-lg transition-all cursor-pointer"
                    onClick={() => {
                      setSelectedTutorial(tutorial);
                      setCurrentStep(0);
                    }}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="font-semibold text-slate-800 flex-1">{tutorial.title}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${difficultyColors[tutorial.difficulty]} ml-2`}>
                        {tutorial.difficulty}
                      </span>
                    </div>
                    
                    <p className="text-slate-600 text-sm mb-4">{tutorial.description}</p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-slate-500">
                        <span>{tutorial.duration}</span>
                        <span>{tutorial.steps.length} steps</span>
                      </div>
                      
                      <button className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        <Play className="w-4 h-4" />
                        <span>Start</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TutorialInterface;