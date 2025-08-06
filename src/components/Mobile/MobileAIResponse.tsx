import React, { useState } from 'react';
import { Copy, Download, Radio, FileText, Check, Loader2 } from 'lucide-react';
import { PodcastPlayer } from '../Workspace/ModularNetworkViewV2/components/AIPanel/PodcastPlayer';

interface MobileAIResponseProps {
  response: string;
  isLoading: boolean;
  className?: string;
}

const MobileAIResponse: React.FC<MobileAIResponseProps> = ({
  response,
  isLoading,
  className = ''
}) => {
  const [showPodcast, setShowPodcast] = useState(false);
  const [copied, setCopied] = useState(false);
  const takeawaysCount = 5; // Default takeaways count

  // Dynamic takeaways replacement function (from desktop version)
  const replaceDynamicTakeaways = (text: string): string => {
    return text
      .replace(/Top \d+ Key Takeaways/gi, `Top ${takeawaysCount} Key Takeaways`)
      .replace(/Top \d+ Takeaways/gi, `Top ${takeawaysCount} Takeaways`)
      .replace(/🚀 Top \d+ Key Takeaways/gi, `🚀 Top ${takeawaysCount} Key Takeaways`)
      .replace(/## 🚀 Top \d+ Key Takeaways/gi, `## 🚀 Top ${takeawaysCount} Key Takeaways`);
  };

  // Enhanced markdown processing function (from desktop version)
  const processMarkdown = (text: string): string => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900 dark:text-gray-100">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-gray-800 dark:text-gray-200">$1</em>')
      .replace(/^- (.*$)/gm, '<div class="flex items-center" style="margin-bottom: 2px; line-height: 1.4;"><div class="flex-shrink-0 mr-2" style="color: #3b82f6; font-size: 0.875rem; font-weight: bold;">▶</div><div class="flex-1 text-gray-800 dark:text-gray-200" style="line-height: 1.4; font-size: 1.125rem;">$1</div></div>')
      .replace(/\n/g, '<br />')
      .replace(/<br \/>\s*<br \/>/g, '<br /><br />');
  };

  // Section color helper (from desktop version)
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
    } else if (header.includes('Sources')) {
      return 'from-gray-500 to-slate-600';
    }
    return 'from-indigo-500 to-purple-600';
  };

  // Section-aware citation stripping - preserves citations in Sources section
  const stripCitationsSelectively = (text: string) => {
    // Split into sections first to identify Sources section
    const sections = text.split(/(?=^## )/gm);
    
    return sections.map(section => {
      const lines = section.split('\n');
      const headerLine = lines[0];
      
      // Check if this is a Sources section - preserve all citations here
      if (headerLine && (headerLine.toLowerCase().includes('sources') || 
                        headerLine.toLowerCase().includes('references') ||
                        headerLine.toLowerCase().includes('citations'))) {
        console.log('🔗 PRESERVING: Sources section found, keeping all citations');
        return section; // Return unchanged
      }
      
      // For all other sections, strip citations
      return section
        // CRITICAL: Strip markdown links [text](url) - replace with just the text
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        // CRITICAL: Strip parenthetical citations like (source.com), (website.com), etc.
        .replace(/\([^)]*\.(com|org|net|edu|gov|io|co|uk|ca|au)[^)]*\)/gi, '')
        // CRITICAL: Strip standalone URLs that might slip through
        .replace(/https?:\/\/[^\s<>"]+/gi, '')
        // CRITICAL: Strip reference-style citations like [1], [2], etc.
        .replace(/\[\d+\]/g, '')
        // Clean up any remaining double spaces from removed citations (but preserve line breaks)
        .replace(/[ \t]{2,}/g, ' ')
        // Clean up empty parentheses left from citation removal
        .replace(/\(\s*\)/g, '')
        // Clean up double periods or commas from citation removal
        .replace(/[.,]{2,}/g, '.')
        // Clean up spaces before punctuation
        .replace(/\s+([.,;!?])/g, '$1');
    }).join('\n').trim();
  };

  // Enhanced response renderer (from desktop version)
  const renderEnhancedResponse = (response: string) => {
    if (!response) return null;

    // Debug: Log original response
    console.log('🔴 MOBILE - ORIGINAL AI Response:', response.substring(0, 500) + '...');
    console.log('🔴 MOBILE - Contains ## headers:', response.includes('##'));

    // Apply dynamic takeaways replacement
    let processedResponse = replaceDynamicTakeaways(response);
    
    // Strip citations selectively (preserve in Sources section)
    processedResponse = stripCitationsSelectively(processedResponse);
    
    // FIX: Add missing ## header to first section if it's missing
    const lines = processedResponse.split('\n');
    if (lines.length > 0 && !lines[0].startsWith('##') && !lines[0].startsWith('#')) {
      const firstLine = lines[0].trim();
      if (firstLine.length > 0 && firstLine.length < 100 &&
          (firstLine.includes('Takeaway') || firstLine.includes('Key') || firstLine.includes('Summary'))) {
        console.log('🔧 MOBILE - FIXING: Adding ## to first line:', firstLine);
        lines[0] = '## ' + firstLine;
        processedResponse = lines.join('\n');
      }
    }
    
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
    
    console.log('📊 MOBILE - Found sections:', sections.length, sections.map(s => s.substring(0, 50) + '...'));
    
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
            {/* Enhanced Card with unified design - EXACT DESKTOP REPLICA */}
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
                  <div className="prose dark:prose-invert max-w-none prose-lg">
                    <div 
                      className="text-gray-900 dark:text-gray-100 text-lg leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: processMarkdown(content)
                      }}
                    />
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
                <div className="prose dark:prose-invert max-w-none prose-lg">
                  <div 
                    className="text-gray-900 dark:text-gray-100 leading-relaxed text-lg"
                    dangerouslySetInnerHTML={{
                      __html: processMarkdown(section)
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      }
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(response);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([response], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className={`bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 ${className}`}>
        <div className="flex items-center justify-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
          <span className="text-slate-600 dark:text-slate-400">
            Analyzing your query...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Response Header */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Analysis Result
          </h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Copy response"
            >
              {copied ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4 text-slate-500" />
              )}
            </button>
            <button
              onClick={handleDownload}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Download as text"
            >
              <Download className="w-4 h-4 text-slate-500" />
            </button>
            <button
              onClick={() => setShowPodcast(!showPodcast)}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Generate podcast"
            >
              <Radio className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Enhanced Response Content (matching desktop version) */}
        <div className="space-y-4">
          {renderEnhancedResponse(response)}
        </div>
      </div>

      {/* Podcast Player */}
      {showPodcast && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-slate-900 dark:text-slate-100">
                Podcast Version
              </h4>
              <button
                onClick={() => setShowPodcast(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                ×
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Listen to your analysis as a professional podcast
            </p>
          </div>
          <div className="p-4">
            <PodcastPlayer
              aiResponse={response}
              isVisible={showPodcast}
              onClose={() => setShowPodcast(false)}
            />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setShowPodcast(!showPodcast)}
          className="flex items-center justify-center space-x-2 p-3 bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white rounded-lg transition-all duration-200"
        >
          <Radio className="w-4 h-4" />
          <span className="text-sm font-medium">
            {showPodcast ? 'Hide' : 'Play'} Podcast
          </span>
        </button>
        
        <button
          onClick={handleDownload}
          className="flex items-center justify-center space-x-2 p-3 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg transition-colors"
        >
          <FileText className="w-4 h-4" />
          <span className="text-sm font-medium">Export</span>
        </button>
      </div>

      {/* Disclaimer */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
        <p className="text-xs text-amber-800 dark:text-amber-200">
          <strong>Disclaimer:</strong> This analysis is for educational purposes only and should not be considered financial advice. 
          Always conduct your own research before making investment decisions.
        </p>
      </div>
    </div>
  );
};

export default MobileAIResponse;
