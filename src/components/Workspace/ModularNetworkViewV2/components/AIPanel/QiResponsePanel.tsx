import React, { useRef, useEffect } from 'react';
import { X, Settings, Key, Loader2, Copy, Download, Sparkles, FileText, Radio } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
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
  networkState,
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
          const companyName = currentProject?.name;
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

  const handleExportToPDF = async () => {
    if (!aiResponse) return;

    // Create a new window for PDF generation
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const timestamp = new Date().toLocaleString();
    
    // PDF-specific markdown processing function
    const processPDFMarkdown = (text: string): string => {
      return text
        // Bold text for headings and emphasis
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic text
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Section headers
        .replace(/^## (.*$)/gm, '<h2>$1</h2>')
        // Bullet points - use CSS classes for PDF
        .replace(/^- (.*$)/gm, '<div class="bullet-item"><div class="bullet-arrow">▶</div><div class="bullet-text">$1</div></div>')
        // Line breaks
        .replace(/\n/g, '<br />')
        // Clean up extra breaks
        .replace(/<br \/>\s*<br \/>/g, '<br /><br />');
    };
    
    // Process the AI response with proper formatting for PDF
    const processedContent = processPDFMarkdown(aiResponse);
    
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Qi AI Response - ${timestamp}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            color: #1a202c;
            padding: 2rem;
            max-width: 210mm;
            margin: 0 auto;
            line-height: 1.6;
          }
          
          .document-container {
            background: white;
            border-radius: 1.5rem;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.15);
            overflow: hidden;
          }
          
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 3rem 2rem;
            text-align: center;
            position: relative;
          }
          
          .header::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse"><circle cx="50" cy="50" r="1" fill="%23ffffff" opacity="0.1"/></pattern></defs><rect width="100" height="100" fill="url(%23grain)"/></svg>');
          }
          
          .title {
            font-size: 2.5rem;
            font-weight: 700;
            margin-bottom: 0.5rem;
            position: relative;
            z-index: 1;
          }
          
          .subtitle {
            font-size: 1.1rem;
            opacity: 0.9;
            font-weight: 300;
            position: relative;
            z-index: 1;
          }
          
          .meta-info {
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            padding: 1rem 2rem;
            border-bottom: 1px solid #e2e8f0;
          }
          
          .content {
            padding: 2.5rem;
            font-size: 1.1rem;
            line-height: 1.7;
            color: #2d3748;
          }
          
          .content h2 {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.75rem;
            margin: 2rem 0 1rem 0;
            font-size: 1.3rem;
            font-weight: 600;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          }
          
          .content h2:first-child {
            margin-top: 0;
          }
          
          /* Enhanced bullet styles for PDF */
          .bullet-item {
            display: flex;
            align-items: flex-start;
            margin-bottom: 0.5rem;
            padding: 0.25rem 0;
          }
          
          .bullet-arrow {
            color: #3b82f6;
            font-size: 0.875rem;
            font-weight: bold;
            margin-right: 0.5rem;
            margin-top: 0.1rem;
            flex-shrink: 0;
          }
          
          .bullet-text {
            flex: 1;
            font-size: 1.125rem;
            line-height: 1.4;
            color: #2d3748;
          }
          
          .footer {
            background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%);
            padding: 1.5rem;
            text-align: center;
            border-top: 1px solid #e2e8f0;
          }
          
          @media print {
            body {
              background: white;
              padding: 0;
            }
            
            .document-container {
              box-shadow: none;
              border-radius: 0;
            }
            
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            
            .content h2 {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            
            .bullet-arrow {
              color: #667eea !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="document-container">
          <div class="header">
            <h1 class="title">🚀 Qi AI Response</h1>
            <div class="subtitle">Professional AI Analysis Report</div>
          </div>
          
          <div class="meta-info">
            <div style="text-align: center; color: #64748b; font-size: 0.9rem;">
              Generated: ${timestamp}
            </div>
          </div>
          
          <div class="content">${processedContent}</div>
          
          <div class="footer">
            <div style="text-align: center; color: #a0aec0; font-size: 0.8rem;">
              Powered by Qi Response Intelligence
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    
    // Wait for content to load, then print
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    };
  };



  // Note: renderEnhancedResponse function removed - now using ReactMarkdown directly

  // Generate network summary for context
  const networkSummary = React.useMemo(() => {
    if (!networkState) return 'No network data available';
    
    const nodeCount = networkState.nodes?.length || 0;
    const connectionCount = networkState.connections?.length || 0;
    const activeNodes = networkState.nodes?.filter(n => n.activated)?.length || 0;
    
    return `${nodeCount} nodes, ${connectionCount} connections, ${activeNodes} active`;
  }, [networkState]);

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
      {/* Modern Card Header */}
      <div className="p-6 bg-white dark:bg-gray-900">
        <div className="bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl shadow-lg">
                <Sparkles className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-bold text-white text-xl mb-1">Qi Response</h3>
                <span className="text-white/80 text-sm bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full">
                  AI Assistant
                </span>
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

      {/* Modern Network Context Card */}
      <div className="p-6 bg-white dark:bg-gray-900">
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-5 border border-emerald-200 dark:border-gray-700 shadow-lg">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex-shrink-0">
              <Sparkles className="text-white w-4 h-4" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Network Context</h4>
              <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-3 backdrop-blur-sm">
                  {networkSummary}
                </div>
                {currentProject && (
                  <div className="mt-3 flex items-center space-x-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Project: {currentProject.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Response Content Cards */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-6 bg-white dark:bg-gray-900 min-h-0">
        {isLoading ? (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-8 border border-blue-200 dark:border-gray-700 shadow-lg">
            <div className="flex items-center justify-center space-x-4">
              <div className="relative">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <div className="absolute inset-0 w-8 h-8 border-2 border-blue-200 rounded-full animate-pulse"></div>
              </div>
              <div className="text-gray-700 dark:text-gray-300">
                <div className="font-semibold text-lg">Generating Response</div>
                <div className="text-sm text-blue-600 dark:text-blue-400 flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
                  Analyzing with Qi Response Intelligence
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
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyResponse}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Copy Response"
                  >
                    <Copy className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
                  </button>
                  <button
                    onClick={handleDownloadResponse}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Download Response"
                  >
                    <Download className="w-5 h-5 text-white group-hover:-translate-y-1 transition-transform" />
                  </button>
                  <button
                    onClick={handleExportToPDF}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Export to PDF"
                  >
                    <FileText className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
                  </button>
                  <button
                    onClick={() => setShowPodcastPlayer(true)}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20 relative"
                    title={podcastSaved ? "Listen as Podcast (Auto-saved)" : "Listen as Podcast"}
                  >
                    <Radio className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                    {podcastSaved && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Enhanced Response Content with Mobile-Style Cards */}
            <div className="p-6 space-y-6">
              {(() => {
                // Apply dynamic takeaways replacement using takeawaysCount
                const processedResponse = aiResponse
                  .replace(/Top \d+ Key Takeaways/gi, `Top ${takeawaysCount} Key Takeaways`)
                  .replace(/Top \d+ Takeaways/gi, `Top ${takeawaysCount} Takeaways`)
                  .replace(/🚀 Top \d+ Key Takeaways/gi, `🚀 Top ${takeawaysCount} Key Takeaways`)
                  .replace(/## 🚀 Top \d+ Key Takeaways/gi, `## 🚀 Top ${takeawaysCount} Key Takeaways`);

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
                      <div key={index} className="mb-6">
                        {/* Enhanced Card with unified design - MOBILE STYLE */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]">
                          {/* Card Header with gradient */}
                          <div className={`bg-gradient-to-r ${getSectionColor(headerText)} p-5`}>
                            <h3 className="text-white font-bold text-xl flex items-center">
                              <div className="w-2 h-8 bg-white/30 rounded-full mr-3"></div>
                              {headerText}
                            </h3>
                          </div>
                          
                          {/* Card Content */}
                          {content && (
                            <div className="p-6 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
                              <div className="prose dark:prose-invert max-w-none prose-lg prose-table:text-sm">
                                <ReactMarkdown 
                                  remarkPlugins={[remarkGfm]}
                                  components={{
                                    // Custom bullet points to match mobile
                                    ul: ({children}) => (
                                      <ul className="space-y-2 my-4">
                                        {children}
                                      </ul>
                                    ),
                                    li: ({children}) => (
                                      <li className="flex items-start" style={{marginBottom: '8px', lineHeight: '1.4'}}>
                                        <div className="flex-shrink-0 mr-3 mt-1" style={{color: '#3b82f6', fontSize: '0.875rem', fontWeight: 'bold'}}>
                                          ▶
                                        </div>
                                        <div className="flex-1 text-gray-800 dark:text-gray-200" style={{lineHeight: '1.4', fontSize: '1.125rem'}}>
                                          {children}
                                        </div>
                                      </li>
                                    ),
                                    // Enhanced table styling
                                    table: ({children}) => (
                                      <div className="overflow-x-auto my-4">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg">
                                          {children}
                                        </table>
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
                                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-r border-gray-200 dark:border-gray-600 last:border-r-0">
                                        {children}
                                      </th>
                                    ),
                                    td: ({children}) => (
                                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-r border-gray-200 dark:border-gray-600 last:border-r-0">
                                        {children}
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
                                      <p className="mb-4 text-gray-900 dark:text-gray-100 leading-relaxed">
                                        {children}
                                      </p>
                                    )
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
                      <div key={index} className="mb-6">
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                          <div className="p-6 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
                            <div className="prose dark:prose-invert max-w-none prose-lg prose-table:text-sm">
                              <ReactMarkdown 
                                remarkPlugins={[remarkGfm]}
                                components={{
                                  // Custom bullet points to match mobile
                                  ul: ({children}) => (
                                    <ul className="space-y-2 my-4">
                                      {children}
                                    </ul>
                                  ),
                                  li: ({children}) => (
                                    <li className="flex items-start" style={{marginBottom: '8px', lineHeight: '1.4'}}>
                                      <div className="flex-shrink-0 mr-3 mt-1" style={{color: '#3b82f6', fontSize: '0.875rem', fontWeight: 'bold'}}>
                                        ▶
                                      </div>
                                      <div className="flex-1 text-gray-800 dark:text-gray-200" style={{lineHeight: '1.4', fontSize: '1.125rem'}}>
                                        {children}
                                      </div>
                                    </li>
                                  ),
                                  // Enhanced table styling
                                  table: ({children}) => (
                                    <div className="overflow-x-auto my-4">
                                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg">
                                        {children}
                                      </table>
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
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-r border-gray-200 dark:border-gray-600 last:border-r-0">
                                      {children}
                                    </th>
                                  ),
                                  td: ({children}) => (
                                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-r border-gray-200 dark:border-gray-600 last:border-r-0">
                                      {children}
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
                                    <p className="mb-4 text-gray-900 dark:text-gray-100 leading-relaxed">
                                      {children}
                                    </p>
                                  )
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
            
            {/* Response Footer */}
            <div className="px-6 pb-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>Response generated at {new Date().toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center space-x-4">
                  <span>{aiResponse.length} characters</span>
                  <span>{aiResponse.split('\n').length} lines</span>
                </div>
              </div>
            </div>
          </div>
        ) : !currentApiKey ? (
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-8 border border-amber-200 dark:border-gray-700 shadow-lg">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg">
                <Key className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-xl font-bold text-amber-800 dark:text-amber-200 mb-2">API Key Required</h4>
              <p className="text-amber-700 dark:text-amber-300 text-sm max-w-sm mx-auto leading-relaxed">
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
          <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-12 border border-violet-200 dark:border-gray-700 shadow-lg">
            <div className="text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-violet-400 via-purple-500 to-pink-500 rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-xl">
                <Sparkles className="w-12 h-12 text-white animate-pulse" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-3">Ready for AI Magic</h3>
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
