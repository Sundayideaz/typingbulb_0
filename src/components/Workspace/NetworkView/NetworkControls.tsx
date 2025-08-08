import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Send, RotateCcw, Search, Eye } from 'lucide-react';
import { useNetworkState } from '../../../hooks/useNetworkState';
import DatabaseDrivenCompanyLookupService from '../../../services/databaseDrivenCompanyLookup';
import { companySectorsService } from '../../../services/companySectorsService';
import { Node as NetworkNode, Connection, NetworkState } from '../../../types';
import { logDebug } from '../../../utils/logger';
import { PromptPreviewModal } from './PromptPreviewModal';
import { generateLLMPromptForAI, MagicToolsInputs } from '../../../utils/promptGenerator';
import { TrigramSearchService } from '../../../services/trigramSearchService';

interface NetworkControlsProps {
  networkState: NetworkState;
  currentProject: { id: string; name: string };
  onReset: () => void;
  sendToLLM?: () => void;
  useBulbMode?: boolean;
  setUseBulbMode?: (mode: boolean) => void;
  setParentKeyword?: (keyword: string) => void;
  // Magic Tools panel states
  showAIEnhancementsPanel?: boolean;
  showResponseStructurePanel?: boolean;
  showEnhancedPromptPanel?: boolean;
  onToggleAIEnhancements?: () => void;
  onToggleResponseStructure?: () => void;
  onToggleEnhancedPrompt?: () => void;
  // Zoom controls
  zoomLevel?: number;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetZoom?: () => void;
  // Mobile awareness
  isMobileView?: boolean;
  // Magic Tools content for prompt preview
  magicToolsInputs?: MagicToolsInputs;
}

const NetworkControls: React.FC<NetworkControlsProps> = ({
  networkState,
  currentProject,
  onReset,
  sendToLLM,
  // Unused props - keeping for future compatibility
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  useBulbMode = true,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  setUseBulbMode,
  setParentKeyword,
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt,
  // Zoom controls
  zoomLevel = 1,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  isMobileView = false,
  magicToolsInputs
}: NetworkControlsProps) => {
  console.log('🔍 NetworkControls component loaded with trigram search functionality');
  console.log('🔧 NetworkControls received props:', {
    onToggleAIEnhancements: !!onToggleAIEnhancements,
    onToggleResponseStructure: !!onToggleResponseStructure,
    onToggleEnhancedPrompt: !!onToggleEnhancedPrompt,
    showAIEnhancementsPanel,
    showResponseStructurePanel,
    showEnhancedPromptPanel
  });

  const { activateByKeyword } = useNetworkState();
  const [keyword, setKeyword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();
  const processingTimeoutRef = useRef<NodeJS.Timeout>();
  
  // Prompt preview state
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [previewPrompt, setPreviewPrompt] = useState('');

  // State for quick keywords loaded from companies and sectors
  const [quickKeywords, setQuickKeywords] = useState<string[]>([]);
  
  // Smart search state (works invisibly in background)
  const [searchResults, setSearchResults] = useState<{id: string, name: string, description: string | null, similarityScore: number, type: string}[]>([]);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();
  
  // Load quick keywords from database (replaces hardcoded arrays)
  useEffect(() => {
    const loadQuickKeywords = async () => {
      if (!currentProject?.id) {
        console.log('🚨 No current project available for quickKeywords');
        setQuickKeywords([]);
        return;
      }
      
      try {
        console.log('📊 [DATABASE] Loading quick keywords from database...');
        
        // Use the new database-driven service method
        const lookupService = DatabaseDrivenCompanyLookupService.getInstance();
        const keywords = await lookupService.getQuickKeywords();
        
        console.log(`✅ [DATABASE] Loaded ${keywords.length} quick keywords from database:`, keywords);
        
        // Filter keywords with more than 3 characters, then limit to 5 for cleaner UI
        const filteredKeywords = keywords.filter(keyword => keyword.length > 3);
        setQuickKeywords(filteredKeywords.slice(0, 5));
      } catch (error) {
        console.error('❌ Error loading quick keywords:', error);
        // Fallback to node names if services fail
        if (!networkState?.nodes) {
          setQuickKeywords([]);
          return;
        }
        
        const fallbackKeywords = networkState.nodes
          .filter((node: NetworkNode) => node.name && node.name.trim() !== '')
          .map((node: NetworkNode) => node.name)
          .filter(name => name.length > 3) // Filter keywords with more than 3 characters
          .sort()
          .slice(0, 5); // Limit to 5 keywords
        
        // Using fallback keywords from node names
        setQuickKeywords(fallbackKeywords);
      }
    };
    
    loadQuickKeywords();
  }, [currentProject?.id, networkState?.nodes, onReset]);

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
      const lookupService = DatabaseDrivenCompanyLookupService.getInstance();
      
      // Database-driven approach: Always try sector lookup first
      const companySectorMappings = await companySectorsService.getCompanySectorMappings();
      
      // Check if input matches any sector name (exact match only - let enhanced search handle fuzzy matching)
      const matchingSector = Object.values(companySectorMappings).find((mapping: { categoryName: string; categoryId: string; description?: string }) => 
        mapping.categoryName?.toLowerCase() === input.toLowerCase()
      );
      
      if (matchingSector) {
        
        // Get all companies in this sector
        const companiesInSector = Object.entries(companySectorMappings)
          .filter(([, mapping]: [string, { categoryName: string; categoryId: string; description?: string }]) => mapping.categoryName?.toLowerCase() === input.toLowerCase())
          .map(([company]) => company);
        
        // Activate the sector keyword first
        await activateByKeyword(input);
        
        // Then activate representative companies (limit to 5 for performance)
        const representativeCompanies = companiesInSector.slice(0, 5);
        
        for (const company of representativeCompanies) {
          try {
            const companyMapping = await lookupService.findCompany(company);
            if (companyMapping) {
              await activateByKeyword(companyMapping.ticker);
            }
          } catch (error) {
            console.warn(`Failed to activate company ${company}:`, error);
          }
        }
        return;
      }
      
      // Try company lookup with multiple name formats
      let companyMapping = await lookupService.findCompany(input);
      
      // If not found with formatted name, try with lowercase version (database format)
      if (!companyMapping) {
        const lowercaseInput = input.toLowerCase();
        companyMapping = await lookupService.findCompany(lowercaseInput);
      }
      
      // If still not found, try direct database lookup
      if (!companyMapping) {
        const companySectorMappings = await companySectorsService.getCompanySectorMappings();
        
        // Try to find company in database mappings (case insensitive)
        const dbCompanyName = Object.keys(companySectorMappings).find(name => 
          name.toLowerCase() === input.toLowerCase()
        );
        
        if (dbCompanyName) {
          // Try to find corresponding ticker in nodes
          const matchingNode = networkState?.nodes?.find((node: NetworkNode) => 
            node.name && (
              node.name.toLowerCase() === dbCompanyName.toLowerCase() ||
              node.name.toLowerCase().includes(dbCompanyName.toLowerCase()) ||
              dbCompanyName.toLowerCase().includes(node.name.toLowerCase())
            )
          );
          
          if (matchingNode) {
            console.log(`✅ MATCHING NODE FOUND: "${matchingNode.name}"`);
            await activateByKeyword(matchingNode.name);
            return;
          }
        }
      }
      
      if (companyMapping) {
        console.log('✅ COMPANY MAPPING FOUND:', { 
          input: input,
          ticker: companyMapping.ticker,
          companyName: companyMapping.companyName || 'N/A'
        });
        
        console.log('🎯 ACTIVATING TICKER:', companyMapping.ticker);
        // Activate the found ticker
        await activateByKeyword(companyMapping.ticker);
        return;
      }
      
      console.log('⚠️ NO COMPANY MAPPING FOUND, falling back to direct activation:', input);
      await activateByKeyword(input);
    } catch (error: unknown) {
      console.error('Universal activation failed:', error);
      // Fallback to regular keyword activation
      await activateByKeyword(input);
    }
  }, [activateByKeyword, currentProject?.id, networkState?.nodes]);

  // Handle keyword activation with immediate UI feedback
  const handleKeywordActivation = useCallback(async (keywordToActivate?: string) => {
    const targetKeyword = keywordToActivate || keyword.trim();
    
    if (!targetKeyword) {
      return;
    }
    
    setIsProcessing(true);
    
    try {
      console.log('🎯 Activating keyword:', targetKeyword);
      console.log('🔄 Network state before activation:', {
        totalNodes: networkState?.nodes?.length || 0,
        activatedNodes: networkState?.nodes?.filter(n => n.activated)?.length || 0
      });
      
      // 🎯 ENHANCED: Use PostgreSQL trigram search results with proper semantic node hierarchy
      if (searchResults.length > 0 && searchResults[0].similarityScore > 0.25) {
        console.log('🔍 Using enhanced PostgreSQL search results with keyword-category bridging');
        
        // Check if this is a sector-based search (multiple companies with similar scores = category match)
        const isSectorSearch = searchResults.length >= 3 && 
          searchResults.filter(result => result.similarityScore > 0.25).length >= 3;
        
        if (isSectorSearch) {
          console.log('🏢 Sector-based search detected - activating ONLY Peers node');
          
          // Log Company node label issue for sector searches
          const companyNode = networkState?.nodes?.find(n => n.name === 'Company');
          if (companyNode && companyNode.activationCategoryName) {
            console.log('🧹 Note: Company node has label from previous search:', companyNode.activationCategoryName);
            console.log('🧹 This will be handled by the extraction logic to keep Company node empty in results');
          }
          
          // For sector searches, activate ONLY the Peers node by name (not ID)
          await activateByKeyword('Peers');
          
          // Log the companies that would be represented under Peers
          const companies = searchResults
            .filter(result => result.similarityScore > 0.25)
            .map(result => {
              let companyName = result.name;
              if (result.name.includes(' (via ')) {
                companyName = result.name.split(' (via ')[0];
              }
              return companyName;
            });
          
          console.log('🏢 Companies represented under Peers node:', companies);
          console.log('🚫 STOPPING here - no other nodes should be activated for sector searches');
          
          // Clear search results and RETURN EARLY to prevent any other activation logic
          setSearchResults([]);
          setIsProcessing(false);
          return; // ⚡ CRITICAL: Stop all other activation logic for sector searches
          
        } else {
          console.log('🏢 Individual company search - activating Company nodes');
          
          // For individual company searches, activate specific Company nodes
          for (const result of searchResults) {
            if (result.similarityScore > 0.25) {
              console.log('🎯 Activating individual company:', {
                name: result.name,
                type: result.type,
                similarity: result.similarityScore
              });
              
              // Extract the actual company name from enhanced results
              let companyToActivate = result.name;
              
              // If it's a sector/keyword/category match, extract the company name
              if (result.name.includes(' (via ')) {
                companyToActivate = result.name.split(' (via ')[0];
              }
              
              // Directly activate by keyword (bypass performUniversalActivation to avoid circular logic)
              await activateByKeyword(companyToActivate);
            }
          }
        }
        
        // Clear search results after use
        setSearchResults([]);
      } else {
        // Fallback to original activation logic only if no enhanced results
        console.log('🔄 No enhanced results available, using original activation');
        await performUniversalActivation(targetKeyword);
      }
      
      // Add a small delay to ensure state propagation
      await new Promise(resolve => setTimeout(resolve, 50));
      
      console.log('✅ Keyword activation complete');
      console.log('🔄 Network state after activation:', {
        totalNodes: networkState?.nodes?.length || 0,
        activatedNodes: networkState?.nodes?.filter(n => n.activated)?.length || 0
      });
    } catch (error) {
      console.error('❌ Error activating keyword:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [keyword, performUniversalActivation, networkState, searchResults, activateByKeyword]);

  // Handle keyword input changes with debouncing and trigram search
  const handleKeywordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    console.log('🔍 HANDLE KEYWORD CHANGE CALLED:', value);
    setKeyword(value);
    
    // Sync with parent if provided
    if (setParentKeyword) {
      setParentKeyword(value);
    }
    
    // Clear existing timeouts
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    // Set typing state
    setIsTyping(true);
    
    // Auto-clear activations when input field is empty
    if (!value.trim()) {
      console.log('🔄 Input field cleared - auto-clearing all activations');
      onReset(); // Clear all node activations
      setIsProcessing(false);
      setIsTyping(false);
      return; // Exit early since there's nothing to process
    }
    
    // Handle invisible smart search enhancement
    console.log('🔍 SMART SEARCH LOGIC REACHED:', { value, trimmedLength: value.trim().length });
    if (value.trim().length > 1) {
      console.log('🔍 Value length > 1, triggering background smart search...');
      // Perform smart search in background to enhance keyword matching
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          console.log('🔍 Background smart search for:', value, 'in project:', currentProject.id);
          const results = await TrigramSearchService.search(value, currentProject.id, 10); // Get multiple results for sector detection
          console.log('🔍 Smart search results:', results);
          
          // If we found good fuzzy matches, use them to enhance the keyword activation
          if (results.length > 0 && keyword === value) {
            // Filter results with good similarity scores (>25%)
            const goodMatches = results.filter(result => result.similarityScore > 0.25);
            
            if (goodMatches.length > 0) {
              console.log('🔍 Found', goodMatches.length, 'good fuzzy matches for sector detection');
              console.log('🔍 Best match:', goodMatches[0].name, 'similarity:', goodMatches[0].similarityScore);
              
              // Store ALL good matches for sector detection and activation
              setSearchResults(goodMatches);
            }
          }
        } catch (error) {
          console.error('🔍 Smart search error:', error);
        }
      }, 200); // 200ms delay for smart search
    }
    
    // Check for exact keyword match in any node - activate immediately (case insensitive)
    const trimmedValue = value.trim();
    
    // Check if the input matches any keyword in any node OR matches a node name directly
    const isExactKeywordMatch = networkState?.nodes?.some((node: NetworkNode) => {
      // Check if input matches the node name itself (this is what Quick Keywords are!)
      if (node.name && node.name.toLowerCase() === trimmedValue.toLowerCase()) {
        return true;
      }
      
      // Also check keywords within the node
      if (!node.keywords || !Array.isArray(node.keywords)) return false;
      const hasMatch = node.keywords.some((keyword: string) => {
        return keyword.toLowerCase() === trimmedValue.toLowerCase();
      });
      return hasMatch;
    }) || false;
    
    // Also check if it matches a quick keyword (node name)
    const isQuickKeywordMatch = quickKeywords.some(keyword => {
      const match = keyword.toLowerCase() === trimmedValue.toLowerCase();
      if (match) {
        console.log(`🎯 Found quick keyword match: "${keyword}" === "${trimmedValue}"`);
      }
      return match;
    });
    
    const shouldActivateImmediately = isExactKeywordMatch || isQuickKeywordMatch;
    
    // Real-time input processing
    
    if (shouldActivateImmediately && trimmedValue) {
      setIsTyping(false);
      // Clear any existing debounce to prevent conflicts
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      handleKeywordActivation(trimmedValue);
    } else {
      debounceTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        if (trimmedValue) {
          handleKeywordActivation(trimmedValue);
        }
      }, 300); // 300ms debounce
    }
  }, [setParentKeyword, handleKeywordActivation, quickKeywords, networkState, currentProject.id, keyword]);
  
  // Handle quick keyword selection
  const handleQuickKeyword = useCallback((quickKeyword: string) => {
    logDebug('Quick keyword clicked', { quickKeyword, nodeCount: networkState?.nodes?.length || 0, projectId: currentProject?.id });
    setKeyword(quickKeyword);
    if (setParentKeyword) {
      setParentKeyword(quickKeyword);
    }
    logDebug('Calling handleKeywordActivation from quick keyword click');
    handleKeywordActivation(quickKeyword);
  }, [handleKeywordActivation, setParentKeyword, networkState?.nodes, currentProject?.id]);

  // Note: Smart search now works invisibly in background - no click handlers needed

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

  const activeNodes = useMemo(() => {
    if (!networkState?.nodes) return [];
    return networkState.nodes.filter((n: NetworkNode) => n.activated);
  }, [networkState?.nodes]);

  // Handle prompt preview
  const handlePreviewPrompt = useCallback(async () => {
    try {
      console.log('🔍 Generating prompt preview with Magic Tools content...', {
        keyword,
        hasMagicTools: !!magicToolsInputs,
        pepperContent: magicToolsInputs?.pepperContent?.length || 0,
        picklesContent: magicToolsInputs?.picklesContent?.length || 0,
        refineContent: magicToolsInputs?.refineContent?.length || 0
      });
      const prompt = await generateLLMPromptForAI(keyword || 'No query entered', networkState, magicToolsInputs);
      setPreviewPrompt(prompt);
      setShowPromptPreview(true);
      console.log('✅ Prompt preview generated:', { length: prompt.length, keyword });
    } catch (error) {
      console.error('❌ Error generating prompt preview:', error);
      setPreviewPrompt('Error generating prompt preview');
      setShowPromptPreview(true);
    }
  }, [keyword, networkState, magicToolsInputs]);

  // Always show expanded panel - no collapse functionality

  return (
    <div className="fixed md:relative inset-y-0 left-0 z-50 md:z-auto bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700 overflow-y-auto flex-shrink-0 relative">
      <div className="p-2 md:p-3 space-y-2 md:space-y-3">
        {/* Only show controls if project has nodes */}
        {(networkState?.nodes?.length || 0) > 0 ? (
          <>
            {/* Keyword Input */}
            <div className="space-y-2">
              {!isMobileView && (
                <div>
                  <h4 className="font-medium text-slate-800 dark:text-slate-200 mb-1">Real-time Activation</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                    Type keywords to activate relevant nodes instantly
                  </p>
                </div>
              )}
              
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => {
                        console.log('🔍 INPUT CHANGE EVENT FIRED:', e.target.value);
                        handleKeywordChange(e);
                      }}
                      onKeyPress={(e) => e.key === 'Enter' && handleKeywordActivation()}
                      onFocus={() => {/* Smart search works invisibly - no UI needed */}}
                      onBlur={() => {/* Smart search works invisibly - no UI needed */}}
                      placeholder="Start typing keywords... (smart search enabled)"
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                    {(isProcessing || isTyping) && keyword.trim() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                    
                    {/* Smart search works invisibly in background - no dropdown UI */}
                  </div>
                  {/* Preview Prompt Button */}
                  <button
                    onClick={handlePreviewPrompt}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors touch-manipulation"
                    title="Preview Prompt"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {/* Send to LLM Button */}
                  <button
                    onClick={() => sendToLLM && sendToLLM()}
                    disabled={!sendToLLM}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 disabled:opacity-50 transition-colors touch-manipulation"
                    title="Send to AI"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Bulb Mode Toggle moved to Magic Tools card - removed duplicate */}
                
                {/* Quick Keywords - Hidden on mobile */}
                {!isMobileView && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Quick Keywords from {currentProject.name}:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickKeywords.length > 0 ? (
                        quickKeywords.map((quickKeyword: string) => (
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
                )}

                {/* Current Activation Status - Hidden on mobile */}
                {!isMobileView && keyword && activeNodes.length > 0 && (
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg">
                    <div className="flex items-center space-x-2 mb-1">
                      <Send className="w-4 h-4 text-green-600 dark:text-green-400" />
                      <span className="text-sm font-medium text-green-800 dark:text-green-300 break-words">
                        Active: "{keyword}"
                      </span>
                    </div>
                    <div className="text-xs text-green-700 dark:text-green-400">
                      {activeNodes.length} nodes responding • {(networkState?.connections?.filter((c: Connection) => c.activated)?.length || 0)} connections active
                    </div>
                  </div>
                )}

                {/* No matches indicator - Hidden on mobile */}
                {!isMobileView && keyword && activeNodes.length === 0 && !isProcessing && !isTyping && (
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

            {/* Zoom Controls */}
            {onZoomIn && onZoomOut && onResetZoom && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Zoom Controls
                </h4>
                <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg p-2">
                  {/* Zoom Out */}
                  <button
                    onClick={onZoomOut}
                    className="flex items-center justify-center w-8 h-8 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-md transition-all duration-200 border border-gray-200 dark:border-gray-600"
                    title="Zoom Out"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" x2="16.65" y1="21" y2="16.65"></line>
                      <line x1="8" x2="14" y1="11" y2="11"></line>
                    </svg>
                  </button>
                  
                  {/* Zoom Level Display */}
                  <div className="flex-1 text-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                  </div>
                  
                  {/* Zoom In */}
                  <button
                    onClick={onZoomIn}
                    className="flex items-center justify-center w-8 h-8 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-md transition-all duration-200 border border-gray-200 dark:border-gray-600"
                    title="Zoom In"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" x2="16.65" y1="21" y2="16.65"></line>
                      <line x1="11" x2="11" y1="8" y2="14"></line>
                      <line x1="8" x2="14" y1="11" y2="11"></line>
                    </svg>
                  </button>
                </div>
                
                {/* Reset Zoom */}
                <button
                  onClick={onResetZoom}
                  className="w-full flex items-center justify-center space-x-2 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 active:bg-blue-800 dark:active:bg-blue-500 transition-colors touch-manipulation"
                  title="Reset Zoom to 100%"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="6"></circle>
                    <circle cx="12" cy="12" r="2"></circle>
                  </svg>
                  <span>Reset Zoom</span>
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
      
      {/* Prompt Preview Modal */}
      <PromptPreviewModal
        isOpen={showPromptPreview}
        onClose={() => setShowPromptPreview(false)}
        prompt={previewPrompt}
        onConfirmSend={sendToLLM}
      />
    </div>
  );
};

export default NetworkControls;
