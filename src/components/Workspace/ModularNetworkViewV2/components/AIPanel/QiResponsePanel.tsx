import React, { useRef, useEffect } from 'react';
import { X, Settings, Key, Loader2, Copy, Download, Sparkles, FileText, Radio, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { PodcastPlayer } from './PodcastPlayer';
import { NetworkState, Project } from '../../../../../types';
import { AIProvider } from '../../../ModularNetworkView/types';
import { PodcastTextProcessor } from '../../../../../services/podcastTextProcessor';
import { PodcastDatabaseSQL as PodcastDatabase } from '../../../../../services/podcastDatabaseSQL';

interface QiResponsePanelProps {
  onClose: () => void;
  networkState: NetworkState | null;
  currentProject: Project | null;
  // AI Integration props
  isLoading: boolean;
  aiResponse: string;
  currentApiKey: string;
  selectedProvider: AIProvider;
  aiProviders: Record<AIProvider, { name: string; description: string; hasWebSearch: boolean; keyPrefix: string }>;
  onProviderChange: (provider: AIProvider) => void;
  onApiKeyUpdate: (provider: AIProvider, key: string) => void;
  // Enhanced UI props
  onResize?: (width: number) => void;
  takeawaysCount: number;
}

/**
 * QiResponsePanel - AI Response Display Panel
 * 
 * Displays AI responses from the Qi Response service
 * Integrated with the sendToLLM functionality
 */
export const QiResponsePanel: React.FC<QiResponsePanelProps> = ({
  onClose,
  currentProject,
  isLoading,
  aiResponse,
  currentApiKey,
  selectedProvider,
  aiProviders,
  onProviderChange,
  onApiKeyUpdate,
  onResize,
  takeawaysCount,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = React.useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = React.useState(!currentApiKey);
  const [tempApiKey, setTempApiKey] = React.useState(currentApiKey);
  const [showPodcastPlayer, setShowPodcastPlayer] = React.useState(false);
  const [podcastSaved, setPodcastSaved] = React.useState(false);

  // Handle panel resizing
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isResizing || !onResize) return;
    
    const newWidth = window.innerWidth - e.clientX;
    // Updated constraints: 320px min, max 70% of viewport or 1400px
    const maxWidth = Math.min(1400, window.innerWidth * 0.7);
    const constrainedWidth = Math.max(320, Math.min(maxWidth, newWidth));
    onResize(constrainedWidth);
  }, [isResizing, onResize]);

  const handleMouseUp = React.useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  // Auto-save podcast when AI response is generated
  useEffect(() => {
    const autoSavePodcast = async () => {
      if (aiResponse && !isLoading && !podcastSaved) {
        try {
          const companyName = currentProject?.name || 'Unknown Project';
          console.log('🎙️ Generating natural podcast script with LLM...');
          
          const podcastScript = await PodcastTextProcessor.createPodcastScript(aiResponse, companyName);
          
          await PodcastDatabase.savePodcast(
            podcastScript,
            companyName,
            ['auto-saved', 'qi-insights', 'llm-generated']
          );
          
          setPodcastSaved(true);
          console.log('✅ Podcast auto-saved successfully with natural speech optimization');
        } catch (error) {
          console.error('❌ Failed to auto-save podcast:', error);
          // Still set as saved to prevent retry loops
          setPodcastSaved(true);
        }
      }
    };

    autoSavePodcast();
  }, [aiResponse, isLoading, podcastSaved, currentProject]);

  // Reset podcast saved state when new response starts loading
  useEffect(() => {
    if (isLoading) {
      setPodcastSaved(false);
    }
  }, [isLoading]);

  const handleCopyResponse = () => {
    if (aiResponse) {
      navigator.clipboard.writeText(aiResponse);
    }
  };

  const handleDownloadResponse = () => {
    const blob = new Blob([aiResponse], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qi-response-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportToPDF = () => {
    if (!aiResponse) return;

    try {
      console.log('🔄 Starting PDF export by capturing QI Panel layout...');
      
      // Find the response content container in the current QI Panel
      const responseContainer = document.querySelector('[data-qi-response-content]');
      if (!responseContainer) {
        throw new Error('Could not find QI response content to export.');
      }

      // Create a new window with the exact content and styling
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        throw new Error('Could not open print window. Please allow popups.');
      }

      // Get all the current page's stylesheets
      const stylesheets = Array.from(document.styleSheets)
        .map(sheet => {
          try {
            return Array.from(sheet.cssRules)
              .map(rule => rule.cssText)
              .join('\n');
          } catch {
            return '';
          }
        })
        .join('\n');

      // Clone the response content with all its styling
      const clonedContent = responseContainer.cloneNode(true) as HTMLElement;
      
      // Create print-optimized HTML that preserves the exact QI Panel layout
      const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Lit-Up Insights Report</title>
          <meta charset="utf-8">
          <style>
            /* Include all current page styles */
            ${stylesheets}
            
            /* Print-specific overrides */
            @page {
              margin: 0.75in;
              size: A4;
            }
            
            @media print {
              body {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              
              /* Hide elements we don't want in PDF */
              .export-buttons,
              button,
              [title*="Copy"],
              [title*="Download"],
              [title*="Export"],
              [title*="Podcast"] {
                display: none !important;
              }
              
              /* Ensure backgrounds print */
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              
              /* Optimize for print */
              .bg-gradient-to-br,
              .bg-gradient-to-r {
                background: #f8fafc !important;
                border: 1px solid #e2e8f0 !important;
              }
              
              /* Ensure proper page breaks */
              .section {
                break-inside: avoid;
                page-break-inside: avoid;
              }
            }
            
            /* Print layout container */
            .print-container {
              max-width: 100%;
              margin: 0;
              padding: 20px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            
            .print-header {
              background: linear-gradient(to right, #10b981, #059669);
              color: white;
              padding: 20px;
              text-align: center;
              margin-bottom: 30px;
              border-radius: 12px;
            }
            
            .print-header h1 {
              margin: 0 0 8px 0;
              font-size: 24px;
              font-weight: bold;
            }
            
            .print-header p {
              margin: 0;
              font-size: 14px;
              opacity: 0.9;
            }
            
            .print-footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              text-align: center;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            <div class="print-header">
              <h1>⚡ Lit-Up Insights Report</h1>
              <p>Generated: ${new Date().toLocaleString()}</p>
            </div>
            
            <div class="qi-response-content">
              ${clonedContent.innerHTML}
            </div>
            
            <div class="print-footer">
              Generated by TypingBulb - Think. Link. Lit-Up.
            </div>
          </div>
        </body>
        </html>
      `;

      // Write content to print window
      printWindow.document.write(printContent);
      printWindow.document.close();
      
      // Wait for content to load, then print
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 1000);
      };
      
      console.log('✅ PDF export initiated with preserved QI Panel layout');
      
    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`PDF export failed: ${errorMessage}. Downloading as TXT instead.`);
      // Fallback to simple download
      handleDownloadResponse();
    }
  };


  // Note: renderEnhancedResponse function removed - now using ReactMarkdown directly



  const handleApiKeySubmit = () => {
    if (tempApiKey.trim()) {
      onApiKeyUpdate(selectedProvider, tempApiKey.trim());
      setShowApiKeyInput(false);
    }
  };

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newProvider = e.target.value as AIProvider;
    onProviderChange(newProvider);
    setTempApiKey('');
    setShowApiKeyInput(true);
  };

  return (
    <div
      ref={panelRef}
      className="h-full bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col overflow-hidden"
      style={{
        width: '100%',
        height: '100%',
        maxHeight: '100%', // Respect parent container height
        minHeight: 'min(400px, 100%)', // Don't exceed container
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}
    >
      {/* Resize handle - SUPER VISIBLE */}
      {onResize && (
        <div
          className="absolute -left-3 top-0 w-6 h-full cursor-col-resize bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 transition-all duration-200 z-50 shadow-xl border-r-2 border-white/30"
          onMouseDown={handleMouseDown}
          title="◀▶ Drag to resize panel"
          style={{ marginLeft: '-3px' }}
        >
          {/* Simple resize handle */}
          <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white/60 hover:text-white/90 transition-colors duration-200">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <circle cx="5" cy="12" r="2"/>
              <circle cx="12" cy="12" r="2"/>
              <circle cx="19" cy="12" r="2"/>
            </svg>
          </div>
        </div>
      )}
      {/* Compact TypingBulb Header */}
      <div className="p-4 bg-white dark:bg-gray-900">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg shadow-md">
                <Zap className="text-white animate-pulse" size={20} />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg">Qi Response</h3>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200 hover:scale-110"
                title="API Settings"
              >
                <Settings size={16} className="hover:rotate-90 transition-transform duration-300" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-white/80 hover:text-white hover:bg-red-500/30 rounded-lg transition-all duration-200 hover:scale-110"
                title="Close Panel"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modern API Configuration Card */}
      {showApiKeyInput && (
        <div className="p-6 bg-white dark:bg-gray-900">
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-indigo-200 dark:border-gray-700 shadow-lg">
            <div className="flex items-center mb-4">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-blue-500 rounded-lg mr-3">
                <Settings className="text-white w-5 h-5" />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">AI Configuration</h4>
            </div>
            
            <div className="grid gap-4">
              {/* Provider Selection Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  AI Provider
                </label>
                <select
                  value={selectedProvider}
                  onChange={handleProviderChange}
                  className="w-full px-4 py-3 text-sm border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 hover:border-indigo-300"
                >
                  {Object.entries(aiProviders).map(([key, provider]) => (
                    <option key={key} value={key}>
                      Qi AI {provider.hasWebSearch ? '(Enhanced)' : '(Standard)'}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* API Key Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                  <Key className="w-4 h-4 mr-2 text-indigo-500" />
                  API Key
                </label>
                <div className="flex space-x-3">
                  <input
                    type="password"
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    placeholder="Enter your AI API key"
                    className="flex-1 px-4 py-3 text-sm border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 hover:border-indigo-300"
                  />
                  <button
                    onClick={handleApiKeySubmit}
                    disabled={!tempApiKey.trim()}
                    className="px-6 py-3 text-sm bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl disabled:shadow-none transform hover:scale-105 disabled:scale-100"
                  >
                    Save
                  </button>
                </div>
                <div className="flex items-center mt-3 text-xs text-gray-500 dark:text-gray-400">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  Your API key is stored locally and never sent to our servers.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}



      {/* Modern Response Content Cards */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-6 bg-white dark:bg-gray-900 min-h-0">
        {isLoading ? (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 border border-blue-200 dark:border-gray-700 shadow-lg">
            <div className="flex items-center justify-center space-x-4">
              <div className="relative">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <div className="absolute inset-0 w-8 h-8 border-2 border-blue-200 rounded-full animate-pulse"></div>
              </div>
              <div className="text-gray-700 dark:text-gray-300">
                <div className="font-semibold text-base sm:text-lg">Generating Response</div>
                <div className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse flex-shrink-0"></div>
                  <span className="truncate">Analyzing with Qi Response Intelligence</span>
                </div>
              </div>
            </div>
          </div>
        ) : aiResponse ? (
          <div className="bg-gradient-to-br from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
            {/* Response Header */}
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-lg">AI Response</h4>
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="w-2 h-2 bg-green-300 rounded-full animate-pulse"></div>
                      <span className="text-white/90 text-sm">Powered by Qi Response</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
                  <button
                    onClick={handleCopyResponse}
                    className="flex-shrink-0 p-2 sm:p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Copy Response"
                  >
                    <Copy className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:rotate-12 transition-transform" />
                  </button>
                  <button
                    onClick={handleDownloadResponse}
                    className="flex-shrink-0 p-2 sm:p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Download TXT"
                  >
                    <Download className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:-translate-y-1 transition-transform" />
                  </button>
                  <button
                    onClick={handleExportToPDF}
                    className="flex-shrink-0 p-2 sm:p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Export PDF"
                  >
                    <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:rotate-12 transition-transform" />
                  </button>
                  <button
                    onClick={() => setShowPodcastPlayer(true)}
                    className="flex-shrink-0 p-2 sm:p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20 relative"
                    title={podcastSaved ? "Listen as Podcast (Auto-saved)" : "Listen as Podcast"}
                  >
                    <Radio className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:scale-110 transition-transform" />
                    {podcastSaved && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Enhanced Response Content with Mobile-Style Cards */}
            <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6" data-qi-response-content>
              {(() => {
                // Apply dynamic takeaways replacement and fix HTML span rendering
                let processedResponse = aiResponse
                  .replace(/Top \d+ Key Takeaways/gi, `Top ${takeawaysCount} Key Takeaways`)
                  .replace(/Top \d+ Takeaways/gi, `Top ${takeawaysCount} Takeaways`)
                  .replace(/🚀 Top \d+ Key Takeaways/gi, `🚀 Top ${takeawaysCount} Key Takeaways`)
                  .replace(/## 🚀 Top \d+ Key Takeaways/gi, `## 🚀 Top ${takeawaysCount} Key Takeaways`);

                // Robust fix for literal HTML span tags - extract numbers and format them properly
                processedResponse = processedResponse.replace(
                  /<span class="number-highlight">([^<]+)<\/span>/g, 
                  (_, number) => `**${number.trim()}**`
                ).replace(
                  /&lt;span class=&quot;number-highlight&quot;&gt;([^&]+)&lt;\/span&gt;/g,
                  (_, number) => `**${number.trim()}**`
                ).replace(
                  /&lt;span class="number-highlight"&gt;([^&]+)&lt;\/span&gt;/g,
                  (_, number) => `**${number.trim()}**`
                );

                // Enhanced section detection - try multiple header formats
                let sections = processedResponse.split(/(?=^## )/gm).filter(section => section.trim());
                
                // If no ## headers found, try other formats
                if (sections.length <= 1) {
                  sections = processedResponse.split(/(?=^# )/gm).filter(section => section.trim());
                }
                
                // If still no sections, try **Bold Headers**
                if (sections.length <= 1) {
                  sections = processedResponse.split(/(?=^\*\*[^*]+\*\*)/gm).filter(section => section.trim());
                }

                // Section color helper
                const getSectionColor = (header: string) => {
                  if (header.includes('Takeaway') || header.includes('🚀')) {
                    return 'from-blue-500 to-indigo-600';
                  } else if (header.includes('Financial') || header.includes('💰')) {
                    return 'from-green-500 to-emerald-600';
                  } else if (header.includes('Operational') || header.includes('⚙️')) {
                    return 'from-purple-500 to-violet-600';
                  } else if (header.includes('Market') || header.includes('News') || header.includes('📰')) {
                    return 'from-orange-500 to-red-600';
                  } else if (header.includes('Expert') || header.includes('Analyst') || header.includes('🎯')) {
                    return 'from-teal-500 to-cyan-600';
                  } else if (header.includes('Sources') || header.includes('📚')) {
                    return 'from-gray-500 to-slate-600';
                  } else {
                    return 'from-indigo-500 to-purple-600';
                  }
                };

                return sections.map((section, index) => {
                  const lines = section.split('\n');
                  const headerLine = lines[0];
                  const content = lines.slice(1).join('\n').trim();
                  
                  // Enhanced header detection for multiple formats
                  let isHeader = false;
                  let headerText = '';
                  
                  if (headerLine.startsWith('## ')) {
                    isHeader = true;
                    headerText = headerLine.replace('## ', '').trim();
                  } else if (headerLine.startsWith('# ')) {
                    isHeader = true;
                    headerText = headerLine.replace('# ', '').trim();
                  } else if (headerLine.match(/^\*\*[^*]+\*\*$/)) {
                    isHeader = true;
                    headerText = headerLine.replace(/\*\*/g, '').trim();
                  } else if (lines.length === 1 && headerLine.trim().length > 0 && headerLine.trim().length < 100) {
                    // Single line sections might be headers
                    isHeader = true;
                    headerText = headerLine.trim();
                  }
                  
                  if (isHeader) {
                    return (
                      <div key={index} className="mb-4 sm:mb-6">
                        {/* Enhanced Card with unified design - BULLETPROOF MOBILE */}
                        <div className="bg-white dark:bg-gray-800 rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-xl sm:hover:shadow-2xl transition-all duration-300 hover:scale-[1.01] sm:hover:scale-[1.02]">
                          {/* Card Header with gradient - Mobile Optimized */}
                          <div className={`bg-gradient-to-r ${getSectionColor(headerText)} p-3 sm:p-4 md:p-5`}>
                            <h3 className="text-white font-bold text-lg sm:text-xl flex items-center">
                              <div className="w-1.5 sm:w-2 h-6 sm:h-8 bg-white/30 rounded-full mr-2 sm:mr-3 flex-shrink-0"></div>
                              <span className="truncate">{headerText}</span>
                            </h3>
                          </div>
                          
                          {/* Card Content */}
                          {content && (
                            <div className="p-3 sm:p-4 md:p-6 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
                              <div className="prose dark:prose-invert max-w-none prose-sm sm:prose-base md:prose-lg prose-table:text-xs sm:prose-table:text-sm">
                                <ReactMarkdown 
                                  remarkPlugins={[remarkGfm]}
                                  rehypePlugins={[rehypeRaw]}
                                  components={{
                                    // Custom bullet points to match mobile
                                    ul: ({children}) => (
                                      <ul className="space-y-1.5 sm:space-y-2 my-3 sm:my-4">
                                        {children}
                                      </ul>
                                    ),
                                    li: ({children}) => (
                                      <li className="flex items-start" style={{marginBottom: '6px', lineHeight: '1.5'}}>
                                        <div className="flex-shrink-0 mr-2 sm:mr-3 mt-0.5 sm:mt-1" style={{color: '#3b82f6', fontSize: '0.75rem', fontWeight: 'bold'}}>
                                          ▶
                                        </div>
                                        <div className="flex-1 text-gray-800 dark:text-gray-200 text-sm sm:text-base" style={{lineHeight: '1.5'}}>
                                          {children}
                                        </div>
                                      </li>
                                    ),
                                    // Enhanced table styling
                                    table: ({children}) => (
                                      <div className="overflow-x-auto my-3 sm:my-4 -mx-3 sm:mx-0">
                                        <div className="min-w-full inline-block align-middle">
                                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg">
                                            {children}
                                          </table>
                                        </div>
                                      </div>
                                    ),
                                    thead: ({children}) => (
                                      <thead className="bg-gray-50 dark:bg-gray-800">
                                        {children}
                                      </thead>
                                    ),
                                    tbody: ({children}) => (
                                      <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                        {children}
                                      </tbody>
                                    ),
                                    th: ({children}) => (
                                      <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-r border-gray-200 dark:border-gray-600 last:border-r-0 whitespace-nowrap">
                                        {children}
                                      </th>
                                    ),
                                    td: ({children}) => (
                                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-900 dark:text-gray-100 border-r border-gray-200 dark:border-gray-600 last:border-r-0">
                                        <div className="break-words">{children}</div>
                                      </td>
                                    ),
                                    // Enhanced text formatting
                                    strong: ({children}) => (
                                      <strong className="font-bold text-gray-900 dark:text-gray-100">
                                        {children}
                                      </strong>
                                    ),
                                    em: ({children}) => (
                                      <em className="italic text-gray-800 dark:text-gray-200">
                                        {children}
                                      </em>
                                    ),
                                    p: ({children}) => (
                                      <p className="mb-3 sm:mb-4 text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed break-words">
                                        {children}
                                      </p>
                                    ),
                                    // Custom component to style LLM-provided number highlights
                                    span: ({className, children, ...props}) => {
                                      if (className === 'number-highlight') {
                                        return (
                                          <span
                                            className="font-semibold"
                                            style={{
                                              color: '#3B82F6',
                                              opacity: 0.9,
                                            }}
                                            {...props}
                                          >
                                            {children}
                                          </span>
                                        );
                                      }
                                      return <span className={className} {...props}>{children}</span>;
                                    },
                                  }}
                                >
                                  {content}
                                </ReactMarkdown>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  } else {
                    // Non-header content - render as clean content without forced headers
                    return (
                      <div key={index} className="mb-4 sm:mb-6">
                        <div className="bg-white dark:bg-gray-800 rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-xl sm:hover:shadow-2xl transition-all duration-300">
                          <div className="p-3 sm:p-4 md:p-6 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
                            <div className="prose dark:prose-invert max-w-none prose-sm sm:prose-base md:prose-lg prose-table:text-xs sm:prose-table:text-sm">
                              <ReactMarkdown 
                                remarkPlugins={[remarkGfm]}
                                rehypePlugins={[rehypeRaw]}
                                components={{
                                  // Custom bullet points to match mobile
                                  ul: ({children}) => (
                                    <ul className="space-y-1.5 sm:space-y-2 my-3 sm:my-4">
                                      {children}
                                    </ul>
                                  ),
                                  li: ({children}) => (
                                    <li className="flex items-start" style={{marginBottom: '6px', lineHeight: '1.5'}}>
                                      <div className="flex-shrink-0 mr-2 sm:mr-3 mt-0.5 sm:mt-1" style={{color: '#3b82f6', fontSize: '0.75rem', fontWeight: 'bold'}}>
                                        ▶
                                      </div>
                                      <div className="flex-1 text-gray-800 dark:text-gray-200 text-sm sm:text-base" style={{lineHeight: '1.5'}}>
                                        {children}
                                      </div>
                                    </li>
                                  ),
                                  // Enhanced table styling
                                  table: ({children}) => (
                                    <div className="overflow-x-auto my-3 sm:my-4 -mx-3 sm:mx-0">
                                      <div className="min-w-full inline-block align-middle">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg">
                                          {children}
                                        </table>
                                      </div>
                                    </div>
                                  ),
                                  thead: ({children}) => (
                                    <thead className="bg-gray-50 dark:bg-gray-800">
                                      {children}
                                    </thead>
                                  ),
                                  tbody: ({children}) => (
                                    <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                      {children}
                                    </tbody>
                                  ),
                                  th: ({children}) => (
                                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-r border-gray-200 dark:border-gray-600 last:border-r-0 whitespace-nowrap">
                                      {children}
                                    </th>
                                  ),
                                  td: ({children}) => (
                                    <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-900 dark:text-gray-100 border-r border-gray-200 dark:border-gray-600 last:border-r-0">
                                      <div className="break-words">{children}</div>
                                    </td>
                                  ),
                                  // Enhanced text formatting
                                  strong: ({children}) => (
                                    <strong className="font-bold text-gray-900 dark:text-gray-100">
                                      {children}
                                    </strong>
                                  ),
                                  em: ({children}) => (
                                    <em className="italic text-gray-800 dark:text-gray-200">
                                      {children}
                                    </em>
                                  ),
                                  p: ({children}) => (
                                    <p className="mb-3 sm:mb-4 text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed break-words">
                                      {children}
                                    </p>
                                  ),
                                  // Custom component to style LLM-provided number highlights (matches node line color)
                                  span: ({className, children, ...props}) => {
                                    if (className === 'number-highlight') {
                                      return (
                                        <span
                                          className="font-semibold"
                                          style={{
                                            color: '#3B82F6',
                                            opacity: 0.9,
                                          }}
                                          {...props}
                                        >
                                          {children}
                                        </span>
                                      );
                                    }
                                    return <span className={className} {...props}>{children}</span>;
                                  },
                                }}
                              >
                                {section}
                              </ReactMarkdown>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                });
              })()}
            </div>
            
            {/* Response Footer - Mobile Optimized */}
            <div className="px-3 sm:px-4 md:px-6 pb-3 sm:pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                  <span className="truncate">Response generated at {new Date().toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center space-x-3 sm:space-x-4 text-xs">
                  <span className="whitespace-nowrap">{aiResponse.length} chars</span>
                  <span className="whitespace-nowrap">{aiResponse.split('\n').length} lines</span>
                </div>
              </div>
            </div>
          </div>
        ) : !currentApiKey ? (
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 border border-amber-200 dark:border-gray-700 shadow-lg">
            <div className="text-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl sm:rounded-2xl mx-auto mb-3 sm:mb-4 flex items-center justify-center shadow-lg">
                <Key className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-amber-800 dark:text-amber-200 mb-2">API Key Required</h4>
              <p className="text-amber-700 dark:text-amber-300 text-sm max-w-sm mx-auto leading-relaxed px-2">
                Configure your AI provider API key above to unlock the power of Qi Response functionality.
              </p>
              <button
                onClick={() => setShowApiKeyInput(true)}
                className="mt-4 px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
              >
                Configure API Key
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 rounded-xl sm:rounded-2xl p-6 sm:p-8 md:p-12 border border-violet-200 dark:border-gray-700 shadow-lg">
            <div className="text-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-gradient-to-br from-violet-400 via-purple-500 to-pink-500 rounded-2xl sm:rounded-3xl mx-auto mb-4 sm:mb-6 flex items-center justify-center shadow-xl">
                <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-white animate-pulse" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-3">Ready for AI Magic</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm max-w-md mx-auto leading-relaxed mb-6">
                Your network is ready for analysis. Click the "Send to LLM" button to unlock insights with {aiProviders[selectedProvider]?.name}.
              </p>
              <div className="flex items-center justify-center space-x-2 text-xs text-violet-600 dark:text-violet-400">
                <div className="w-2 h-2 bg-violet-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Podcast Player Modal */}
      <PodcastPlayer
        aiResponse={aiResponse}
        isVisible={showPodcastPlayer}
        onClose={() => setShowPodcastPlayer(false)}
      />
    </div>
  );
};
