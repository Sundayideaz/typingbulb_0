import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Play, RotateCcw, Zap, Search } from 'lucide-react';
import { NetworkState, Project } from '../../../types';
import { useNetworkState } from '../../../hooks/useNetworkState';

interface NetworkControlsProps {
  networkState: NetworkState;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  currentProject: Project;
  onReset: () => void;
}

const NetworkControls: React.FC<NetworkControlsProps> = ({
  networkState,
  isCollapsed,
  setIsCollapsed,
  currentProject,
  onReset
}) => {
  const { activateByKeyword, runScenario, resetNetwork } = useNetworkState();
  const [keyword, setKeyword] = useState('');
  const [selectedScenario, setSelectedScenario] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();
  const processingTimeoutRef = useRef<NodeJS.Timeout>();

  // Generate dynamic quick keywords from current project's nodes
  const getQuickKeywords = useCallback(() => {
    if (!networkState || !networkState.nodes || networkState.nodes.length === 0) {
      return [];
    }
    
    // Get all keywords from the current project's nodes
    const allKeywords = networkState.nodes.reduce((acc, node) => {
      return acc.concat(node.keywords);
    }, [] as string[]);
    
    if (allKeywords.length === 0) {
      return [];
    }
    
    // Count keyword frequency
    const keywordCounts = allKeywords.reduce((acc, keyword) => {
      const cleanKeyword = keyword.toLowerCase().trim();
      if (cleanKeyword) {
        acc[cleanKeyword] = (acc[cleanKeyword] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);
    
    // Sort by frequency and take top 6
    const sortedKeywords = Object.entries(keywordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([keyword]) => keyword);
    
    return sortedKeywords;
  }, [networkState]);

  const quickKeywords = getQuickKeywords();

  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newKeyword = e.target.value;
    setKeyword(newKeyword);
    setIsTyping(true);
    
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
    }
    
    setIsProcessing(!!newKeyword.trim());
    
    debounceTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      
      if (newKeyword.trim()) {
        activateByKeyword(newKeyword.trim()).then(() => {
          processingTimeoutRef.current = setTimeout(() => {
            setIsProcessing(false);
          }, 800);
        });
      } else {
        resetNetwork();
        setIsProcessing(false);
      }
    }, 150);
  };

  const handleKeywordActivation = async () => {
    if (keyword.trim()) {
      setIsProcessing(true);
      await activateByKeyword(keyword.trim());
      
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
      }
      
      processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 1000);
    }
  };

  const handleScenarioRun = () => {
    if (selectedScenario) {
      setIsProcessing(true);
      runScenario(selectedScenario);
      
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
      }
      
      processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 3000);
    }
  };

  const handleReset = () => {
    // Use the comprehensive reset function passed from parent
    onReset();
    // Also clear local state
    setKeyword('');
    setSelectedScenario('');
    setIsProcessing(false);
    setIsTyping(false);
    
    // Clear timeouts
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
    }
  };

  const handleQuickKeyword = async (quickKeyword: string) => {
    setKeyword(quickKeyword);
    setIsProcessing(true);
    await activateByKeyword(quickKeyword);
    
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
    }
    
    processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 1000);
  };

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
      }
    };
  }, []);

  const activeNodes = useMemo(() => networkState.nodes.filter(n => n.activated), [networkState.nodes]);

  // Collapsed Panel
  if (isCollapsed) {
    return (
      <>
        <div className="hidden md:flex flex-col items-center w-12 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700 py-4">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 rounded-lg transition-colors mb-4"
            title="Expand controls panel"
            aria-label="Expand controls panel"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          
          <div className="flex flex-col items-center space-y-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <Play className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            
            {/* Removed decorative RotateCcw icon to avoid confusion */}
          </div>
        </div>

        {/* Expand Button for Collapsed Panel */}
        <div className="hidden md:block fixed left-12 top-1/2 transform -translate-y-1/2 z-30">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-r-lg shadow-lg hover:bg-white dark:hover:bg-slate-800 hover:shadow-xl transition-all duration-200 group"
            title="Expand controls panel"
            aria-label="Expand controls panel"
          >
            <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-100 transition-colors" />
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="fixed md:relative inset-y-0 left-0 z-50 md:z-auto w-80 md:w-80 lg:w-96 xl:w-80 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700 overflow-y-auto flex-shrink-0">
      <div className="p-4 md:p-6 space-y-4 md:space-y-6">
        {/* Desktop Header with Collapse Button */}
        <div className="hidden md:flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Interactive Controls</h3>
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Collapse panel"
            aria-label="Collapse panel"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Project Info */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-sm font-medium text-blue-800 dark:text-blue-300">Current Project</span>
          </div>
          <div className="text-sm text-slate-800 dark:text-slate-200 font-semibold break-words">{currentProject.name}</div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {networkState.nodes.length} nodes • {networkState.connections.length} connections
          </div>
          {networkState.nodes.length === 0 && (
            <div className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-medium">
              ⚠️ Empty project - add nodes in Management
            </div>
          )}
        </div>

        {/* Only show controls if project has nodes */}
        {networkState.nodes.length > 0 ? (
          <>
            {/* Keyword Input */}
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-slate-800 dark:text-slate-200 mb-2">Real-time Activation</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                  Type keywords to activate relevant nodes instantly
                </p>
              </div>
              
              <div className="space-y-3">
                <div className="flex space-x-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={keyword}
                      onChange={handleKeywordChange}
                      onKeyPress={(e) => e.key === 'Enter' && handleKeywordActivation()}
                      placeholder="Start typing keywords..."
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                    {(isProcessing || isTyping) && keyword.trim() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleKeywordActivation}
                    disabled={!keyword.trim() || isProcessing}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors touch-manipulation"
                  >
                    <Zap className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Quick Keywords */}
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Quick Keywords from {currentProject.name}:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickKeywords.length > 0 ? (
                      quickKeywords.map(quickKeyword => (
                        <button
                          key={quickKeyword}
                          onClick={() => handleQuickKeyword(quickKeyword)}
                          className={`px-3 py-1 text-sm rounded-full transition-colors touch-manipulation ${
                            keyword === quickKeyword
                              ? 'bg-blue-500 text-white'
                              : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50 active:bg-blue-300 dark:active:bg-blue-800'
                          }`}
                        >
                          {quickKeyword}
                        </button>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                        No keywords found in current project nodes
                      </p>
                    )}
                  </div>
                </div>

                {/* Current Activation Status */}
                {keyword && activeNodes.length > 0 && (
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg">
                    <div className="flex items-center space-x-2 mb-1">
                      <Zap className="w-4 h-4 text-green-600 dark:text-green-400" />
                      <span className="text-sm font-medium text-green-800 dark:text-green-300 break-words">
                        Active: "{keyword}"
                      </span>
                    </div>
                    <div className="text-xs text-green-700 dark:text-green-400">
                      {activeNodes.length} nodes responding • {networkState.connections.filter(c => c.activated).length} connections active
                    </div>
                  </div>
                )}

                {/* No matches indicator */}
                {keyword && activeNodes.length === 0 && !isProcessing && !isTyping && (
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/30 rounded-lg">
                    <div className="flex items-center space-x-2 mb-1">
                      <Search className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                      <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300 break-words">
                        No matches for "{keyword}"
                      </span>
                    </div>
                    <div className="text-xs text-yellow-700 dark:text-yellow-400">
                      Try different keywords or check node configurations
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Scenarios */}
            {networkState.scenarios.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-medium text-slate-800 dark:text-slate-200">Test Scenarios</h4>
                
                <div className="space-y-2">
                  {networkState.scenarios.map(scenario => (
                    <div
                      key={scenario.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-all touch-manipulation ${
                        selectedScenario === scenario.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 active:bg-slate-50 dark:active:bg-slate-800/50'
                      }`}
                      onClick={() => setSelectedScenario(scenario.id)}
                    >
                      <div className="font-medium text-slate-800 dark:text-slate-200 break-words">{scenario.name}</div>
                      <div className="text-sm text-slate-600 dark:text-slate-400 break-words">{scenario.description}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {scenario.keywords.map(kw => (
                          <span key={kw} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs rounded">
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                
                <button
                  onClick={handleScenarioRun}
                  disabled={!selectedScenario || isProcessing}
                  className="w-full flex items-center justify-center space-x-2 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
                >
                  {isProcessing && selectedScenario ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Run Scenario</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Reset */}
            <button
              onClick={handleReset}
              className="w-full flex items-center justify-center space-x-2 py-2 bg-slate-600 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-700 dark:hover:bg-slate-600 active:bg-slate-800 dark:active:bg-slate-500 transition-colors touch-manipulation"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Network</span>
            </button>
          </>
        ) : (
          /* Empty project message */
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-4 opacity-30">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400 dark:text-slate-500">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6m0 6v6"/>
                <path d="m21 12-6-3-6 3-6-3"/>
              </svg>
            </div>
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">Empty Project</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-4">This project doesn't have any nodes yet.</p>
            <p className="text-sm text-slate-500 dark:text-slate-500">Go to Management to add nodes, connections, and scenarios.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NetworkControls;