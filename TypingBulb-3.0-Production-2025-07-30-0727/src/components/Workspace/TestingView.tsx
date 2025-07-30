import React, { useState } from 'react';
import { Play, CheckCircle, XCircle, Clock, Target, Zap } from 'lucide-react';
import { useNetworkState } from '../../hooks/useNetworkState';

interface TestResult {
  id: string;
  scenarioName: string;
  keywords: string[];
  expectedNodes: string[];
  actualNodes: string[];
  success: boolean;
  timestamp: Date;
  duration: number;
}

const TestingView: React.FC = () => {
  const { networkState, runScenario, activateByKeyword } = useNetworkState();
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [runningTests, setRunningTests] = useState<string[]>([]);
  const [testKeyword, setTestKeyword] = useState('');

  const runScenarioTest = async (scenarioId: string) => {
    if (!networkState) return;
    
    const scenario = networkState.scenarios.find(s => s.id === scenarioId);
    if (!scenario) return;

    setRunningTests(prev => [...prev, scenarioId]);
    
    const startTime = Date.now();
    
    // Run the scenario
    runScenario(scenarioId);
    
    // Wait for activation to complete
    setTimeout(() => {
      const endTime = Date.now();
      const actualNodes = networkState.nodes.filter(n => n.activated).map(n => n.id);
      
      const result: TestResult = {
        id: Date.now().toString(),
        scenarioName: scenario.name,
        keywords: scenario.keywords,
        expectedNodes: scenario.expectedNodes,
        actualNodes,
        success: scenario.expectedNodes.length === 0 || 
                scenario.expectedNodes.every(nodeId => actualNodes.includes(nodeId)),
        timestamp: new Date(),
        duration: endTime - startTime
      };
      
      setTestResults(prev => [result, ...prev.slice(0, 9)]); // Keep last 10 results
      setRunningTests(prev => prev.filter(id => id !== scenarioId));
    }, 2000);
  };

  const runKeywordTest = async () => {
    if (!testKeyword.trim() || !networkState) return;
    
    const startTime = Date.now();
    
    activateByKeyword(testKeyword);
    
    setTimeout(() => {
      const endTime = Date.now();
      const actualNodes = networkState.nodes.filter(n => n.activated).map(n => n.id);
      
      const result: TestResult = {
        id: Date.now().toString(),
        scenarioName: `Keyword: "${testKeyword}"`,
        keywords: [testKeyword],
        expectedNodes: [],
        actualNodes,
        success: actualNodes.length > 0,
        timestamp: new Date(),
        duration: endTime - startTime
      };
      
      setTestResults(prev => [result, ...prev.slice(0, 9)]);
    }, 1500);
  };

  const runAllTests = () => {
    if (!networkState) return;
    
    networkState.scenarios.forEach((scenario, index) => {
      setTimeout(() => {
        runScenarioTest(scenario.id);
      }, index * 3000); // Stagger tests by 3 seconds
    });
  };

  if (!networkState) {
    return <div className="p-6 text-center text-slate-500">Loading testing suite...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Testing Suite</h2>
          <p className="text-slate-600 mt-1">Test and validate your network behavior</p>
        </div>
        
        <button
          onClick={runAllTests}
          disabled={runningTests.length > 0}
          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Play className="w-4 h-4" />
          <span>Run All Tests</span>
        </button>
      </div>

      {/* Test Controls */}
      <div className="grid grid-cols-2 gap-6">
        {/* Scenario Tests */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Scenario Tests</h3>
          
          <div className="space-y-3">
            {networkState.scenarios.map(scenario => (
              <div key={scenario.id} className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div className="flex-1">
                  <div className="font-medium text-slate-800">{scenario.name}</div>
                  <div className="text-sm text-slate-600">
                    {scenario.keywords.length} keywords • {scenario.expectedNodes.length} expected nodes
                  </div>
                </div>
                
                <button
                  onClick={() => runScenarioTest(scenario.id)}
                  disabled={runningTests.includes(scenario.id)}
                  className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {runningTests.includes(scenario.id) ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Testing</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Test</span>
                    </>
                  )}
                </button>
              </div>
            ))}
            
            {networkState.scenarios.length === 0 && (
              <div className="text-center text-slate-500 py-8">
                <Target className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>No scenarios available for testing</p>
                <p className="text-sm mt-1">Create scenarios in the Management interface</p>
              </div>
            )}
          </div>
        </div>

        {/* Keyword Tests */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Keyword Tests</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Test Keyword
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={testKeyword}
                  onChange={(e) => setTestKeyword(e.target.value)}
                  placeholder="Enter keyword to test..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={runKeywordTest}
                  disabled={!testKeyword.trim()}
                  className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Zap className="w-4 h-4" />
                  <span>Test</span>
                </button>
              </div>
            </div>
            
            <div className="bg-slate-50 rounded-lg p-4">
              <h4 className="font-medium text-slate-800 mb-2">Quick Tests</h4>
              <div className="grid grid-cols-2 gap-2">
                {['text', 'voice', 'language', 'pattern', 'semantic', 'response'].map(keyword => (
                  <button
                    key={keyword}
                    onClick={() => setTestKeyword(keyword)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 text-sm transition-colors"
                  >
                    {keyword}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Test Results */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-4 py-3 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800">Test Results</h3>
        </div>
        
        <div className="divide-y divide-slate-200">
          {testResults.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Clock className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No test results yet</p>
              <p className="text-sm mt-1">Run tests to see results here</p>
            </div>
          ) : (
            testResults.map(result => (
              <div key={result.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      {result.success ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                      <span className="font-medium text-slate-800">{result.scenarioName}</span>
                      <span className="text-sm text-slate-500">
                        {result.duration}ms
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500">Keywords:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {result.keywords.map(keyword => (
                            <span key={keyword} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                              {keyword}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <span className="text-slate-500">Expected Nodes:</span>
                        <div className="text-slate-700 mt-1">
                          {result.expectedNodes.length || 'Any activation'}
                        </div>
                      </div>
                      
                      <div>
                        <span className="text-slate-500">Activated Nodes:</span>
                        <div className="text-slate-700 mt-1">
                          {result.actualNodes.length}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-sm text-slate-500 ml-4">
                    {result.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Test Statistics */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-800">{testResults.length}</div>
          <div className="text-sm text-slate-600">Total Tests</div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-600">
            {testResults.filter(r => r.success).length}
          </div>
          <div className="text-sm text-slate-600">Passed</div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-red-600">
            {testResults.filter(r => !r.success).length}
          </div>
          <div className="text-sm text-slate-600">Failed</div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-600">
            {testResults.length > 0 ? Math.round((testResults.filter(r => r.success).length / testResults.length) * 100) : 0}%
          </div>
          <div className="text-sm text-slate-600">Success Rate</div>
        </div>
      </div>
    </div>
  );
};

export default TestingView;