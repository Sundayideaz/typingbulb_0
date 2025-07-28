import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Zap, RotateCcw, Search, Play, ChevronRight } from 'lucide-react';
import { useNetworkState } from '../../../hooks/useNetworkState';
import { UniversalCompanyLookupService } from '../../../services/universalCompanyLookup';
import { companySectorsService } from '../../../services/companySectorsService';

interface NetworkControlsProps {
  networkState: ReturnType<typeof useNetworkState>;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  currentProject: { id: string; name: string };
  onReset: () => void;
  sendToLLM?: () => void;
  useBulbMode?: boolean;
  setUseBulbMode?: (mode: boolean) => void;
  setParentKeyword?: (keyword: string) => void;
}

const NetworkControls: React.FC<NetworkControlsProps> = ({
  networkState: networkStateHook,
  isCollapsed,
  setIsCollapsed,
  currentProject,
  onReset,
  sendToLLM,
  useBulbMode = true,
  setUseBulbMode,
  setParentKeyword
}) => {
  const { activateByKeyword, updateNetworkState } = useNetworkState();
  const [keyword, setKeyword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();
  const processingTimeoutRef = useRef<NodeJS.Timeout>();

  const networkState = networkStateHook.networkState;

  // Get quick keywords from project nodes
  const getQuickKeywords = () => {
    if (!networkState?.nodes) return [];
    
    const keywords = networkState.nodes
      .map(node => node.name)
      .filter(name => name && name.length > 0)
      .slice(0, 10);
    
    return keywords;
  };

  const quickKeywords = getQuickKeywords();

  // Shared universal activation function
  const performUniversalActivation = useCallback(async (input: string) => {
    console.log('🎯 Universal activation initiated', { inputLength: input.length });
    
    if (!currentProject?.id) {
      console.warn('No current project ID available, falling back to keyword activation');
      await activateByKeyword(input);
      return;
    }
    
    console.log('Project ID available for activation');
    
    try {
      const lookupService = UniversalCompanyLookupService.getInstance();
      
      // Database-driven approach: Always try sector lookup first
      console.log(`Trying sector activation for: "${input}"`);
      
      // Get all company-sector mappings from database
      const companySectorMappings = await companySectorsService.getCompanySectorMappings();
      
      // Check if input matches any sector name (case insensitive)
      const matchingSector = Object.values(companySectorMappings).find(mapping => 
        (mapping as any).categoryName?.toLowerCase() === input.toLowerCase()
      );
      
      if (matchingSector) {
        console.log(`Sector match found: ${(matchingSector as any).categoryName}`);
        
        // Get all companies in this sector
        const companiesInSector = Object.entries(companySectorMappings)
          .filter(([, mapping]) => (mapping as any).categoryName?.toLowerCase() === input.toLowerCase())
          .map(([company]) => company);
        
        console.log(`Found ${companiesInSector.length} companies in sector: ${(matchingSector as any).categoryName}`);
        
        // Activate the sector keyword first
        await activateByKeyword(input);
        
        // Then activate representative companies (limit to 5 for performance)
        const representativeCompanies = companiesInSector.slice(0, 5);
        
        for (const company of representativeCompanies) {
          try {
            const companyMapping = await lookupService.findCompany(company, currentProject.id);
            if (companyMapping) {
              console.log(`Activating company: ${companyMapping.ticker}`);
              await activateByKeyword(companyMapping.ticker);
            }
          } catch (error) {
            console.warn(`Failed to activate company ${company}:`, error);
          }
        }
        
        console.log(`Sector activation complete: ${(matchingSector as any).categoryName} with ${representativeCompanies.length} companies`);
        return;
      }
      
      console.log('No sector match found, trying company lookup');
      
      // Try company lookup
      const companyMapping = await lookupService.findCompany(input, currentProject.id);
      
      if (companyMapping) {
        console.log('Company mapping found', { ticker: companyMapping.ticker });
        
        // Activate the found ticker
        await activateByKeyword(companyMapping.ticker);
        return;
      }
      
      // If no company mapping found, fall back to keyword activation
      console.log('No company mapping found, falling back to keyword activation');
      await activateByKeyword(input);
    } catch (error) {
      console.warn('Error in universal activation, falling back to keyword activation');
      await activateByKeyword(input);
    }
  }, [activateByKeyword, currentProject?.id]);

  // Handle keyword activation
  const handleKeywordActivation = useCallback(async (keywordToActivate?: string) => {
    const targetKeyword = keywordToActivate || keyword.trim();
    
    if (!targetKeyword) {
      return;
    }
    
    setIsProcessing(true);
    
    try {
      console.log('🎯 Activating keyword:', targetKeyword);
      await performUniversalActivation(targetKeyword);
      console.log('✅ Keyword activation complete');
    } catch (error) {
      console.error('❌ Error activating keyword:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [keyword, performUniversalActivation]);

  // Handle keyword input changes with debouncing
  const handleKeywordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setKeyword(value);
    
    // Sync with parent if provided
    if (setParentKeyword) {
      setParentKeyword(value);
    }
    
    // Clear existing timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Set typing state
    setIsTyping(true);
    
    // Debounce the activation
    debounceTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (value.trim()) {
        handleKeywordActivation(value.trim());
      }
    }, 300); // 300ms debounce
  }, [setParentKeyword, handleKeywordActivation]);
  
  // Handle quick keyword selection
  const handleQuickKeyword = useCallback((quickKeyword: string) => {
    setKeyword(quickKeyword);
    if (setParentKeyword) {
      setParentKeyword(quickKeyword);
    }
    handleKeywordActivation(quickKeyword);
  }, [handleKeywordActivation, setParentKeyword]);

  const handleReset = () => {
    // Use the comprehensive reset function passed from parent
    onReset();
    // Also clear local state
    setKeyword('');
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

  // Cleanup timeouts
  useEffect(() => {
    const debounceTimeout = debounceTimeoutRef.current;
    const processingTimeout = processingTimeoutRef.current;
    
    return () => {
      if (debounceTimeout) {
        clearTimeout(debounceTimeout);
      }
      if (processingTimeout) {
        clearTimeout(processingTimeout);
      }
    };
  }, []);

  const activeNodes = useMemo(() => networkState.nodes.filter((n: any) => n.activated), [networkState.nodes]);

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
    <div className="fixed md:relative inset-y-0 left-0 z-50 md:z-auto bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700 overflow-y-auto flex-shrink-0 relative">
      <div className="p-4 md:p-6 space-y-4 md:space-y-6">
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
                    onClick={() => handleKeywordActivation()}
                    disabled={!keyword.trim() || isProcessing}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors touch-manipulation"
                  >
                    <Zap className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Bulb Mode Toggle - Desktop LLM Framework */}
                {(sendToLLM && setUseBulbMode) && (
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-sm font-medium text-slate-800 dark:text-slate-200">AI Enhancement Mode</h5>
                      <div className="flex bg-slate-100 dark:bg-slate-800 rounded-md p-0.5">
                        <button
                          onClick={() => setUseBulbMode(true)}
                          className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                            useBulbMode 
                              ? 'bg-slate-800 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                          title="Enhanced mode with all TypingBulb refinements"
                        >
                          <span>🧂</span>
                          <span className="hidden sm:inline">Salt</span>
                        </button>
                        <button
                          onClick={() => setUseBulbMode(false)}
                          className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                            !useBulbMode 
                              ? 'bg-slate-600 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                          title="Raw mode - send original query without enhancements"
                        >
                          <span>🚫</span>
                          <span className="hidden sm:inline">NoSalt</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {useBulbMode ? 'Enhanced prompts with TypingBulb refinements' : 'Raw queries without modifications'}
                    </p>
                  </div>
                )}
                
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
                      {activeNodes.length} nodes responding • {networkState.connections.filter((c: any) => c.activated).length} connections active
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
