import { useState, useCallback } from 'react';
import NetworkVisualization from '../Workspace/NetworkVisualization/NetworkVisualization';
import { useNetworkState } from '../../hooks/useNetworkState';
import { useResponsiveDesign, getResponsiveValue, getResponsiveClasses } from '../../hooks/useResponsiveDesign';
import { Node, NetworkState } from '../../types';

export default function MobileNetworkView() {
  // Responsive design state
  const responsive = useResponsiveDesign();
  
  // Placeholder state for navigation and panels
  const [activeTab, setActiveTab] = useState<'network' | 'projects' | 'settings'>('network');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Real network state for mobile
  const { networkState } = useNetworkState();
  
  // Responsive values based on screen size
  const zoomLevel = getResponsiveValue({
    xs: 0.30,   // 300×600 screens - very small zoom
    sm: 0.40,   // Regular phones - small zoom
    md: 0.50,   // Tablets - reduced zoom
    default: 1.0
  }, responsive);
  
  const showLabels = getResponsiveValue({
    xs: true,   // Always show labels, but they'll be smaller
    default: true
  }, responsive);

  // Mobile node click handler
  const onNodeClick = useCallback((node: Node) => {
    // TODO: Show node details modal or highlight node, etc.
    // For now, just log
    console.log('Node clicked:', node);
  }, []);

  // Type guards for networkState props
  function getNodes(state: NetworkState | null): Node[] {
    return state && Array.isArray(state.nodes) ? state.nodes : [];
  }
  // Simplified type guards without layers (which don't exist in NetworkState)
  function hasSelectedNodeId(state: NetworkState | null): state is NetworkState & { selectedNodeId: string } {
    return !!state && typeof (state as { selectedNodeId?: unknown }).selectedNodeId === 'string';
  }
  function getSelectedNodeId(state: NetworkState | null): string | undefined {
    return hasSelectedNodeId(state) ? (state as { selectedNodeId: string }).selectedNodeId : undefined;
  }

  // Responsive layout classes
  const headerClasses = getResponsiveClasses({
    xs: "flex items-center justify-between px-2 py-2 bg-gradient-to-r from-blue-700 to-purple-700 text-white shadow-md", // Reduced padding for xs
    sm: "flex items-center justify-between px-3 py-2 bg-gradient-to-r from-blue-700 to-purple-700 text-white shadow-md",
    default: "flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-700 to-purple-700 text-white shadow-md"
  }, responsive);
  
  const titleClasses = getResponsiveClasses({
    xs: "text-sm font-semibold truncate", // Smaller text for xs
    sm: "text-base font-semibold truncate",
    default: "text-lg font-bold"
  }, responsive);
  
  const buttonClasses = getResponsiveClasses({
    xs: "p-1 rounded hover:bg-white/20 transition-colors", // Smaller buttons for xs
    sm: "p-1.5 rounded hover:bg-white/20 transition-colors",
    default: "p-2 rounded hover:bg-white/20 transition-colors"
  }, responsive);

  return (
    <div className="flex flex-col h-screen w-full bg-white overflow-hidden">
      {/* AppBar/Header - Responsive */}
      <header className={headerClasses}>
        <span className={titleClasses}>TypingBulb</span>
        <div className={getResponsiveClasses({
          xs: "flex items-center gap-1", // Reduced gap for xs
          sm: "flex items-center gap-2",
          default: "flex items-center gap-4"
        }, responsive)}>
          {/* Hamburger menu for drawer - Responsive */}
          <button
            onClick={() => setIsDrawerOpen(!isDrawerOpen)}
            className={buttonClasses}
          >
            <svg className={getResponsiveClasses({
              xs: "w-4 h-4", // Smaller icon for xs
              sm: "w-5 h-5",
              default: "w-6 h-6"
            }, responsive)} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          {/* User/Logout placeholder - Responsive */}
          <button className={`rounded-full bg-white/20 transition-all hover:bg-white/30 ${
            getResponsiveClasses({
              xs: "p-1 text-xs font-bold min-w-[24px] h-6", // Very compact for ultra-small
              sm: "p-1.5 text-sm font-bold min-w-[28px] h-7", // Small for phones
              default: "p-2 text-base font-bold min-w-[32px] h-8" // Default for larger screens
            }, responsive)
          }`}>
            <span className={getResponsiveClasses({
              xs: "text-xs", // Smaller text for ultra-small
              sm: "text-sm",
              default: "text-base"
            }, responsive)}>U</span>
          </button>
        </div>
      </header>
      {/* Overlay for very small screens */}
      {isDrawerOpen && (
        <div className="absolute inset-0 bg-black/50 z-10" onClick={() => setIsDrawerOpen(false)} />
      )}
      {/* Ultra-small screen optimization overlay */}
      {responsive.isXs && (
        <div className="absolute top-2 left-2 right-2 z-20 pointer-events-none">
          <div className="bg-black/70 text-white text-xs px-2 py-1 rounded text-center">
            {responsive.width}×{responsive.height} • Optimized for ultra-small screens
          </div>
        </div>
      )}
      {/* Drawer/Tab Navigation - Responsive */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setIsDrawerOpen(false)}>
          <nav className={`absolute left-0 top-0 h-full bg-white shadow-lg flex flex-col ${
            getResponsiveClasses({
              xs: "w-16 p-1 gap-1", // Ultra-narrow icon-only drawer for ultra-small screens
              sm: "w-48 p-2 gap-2", // Narrow drawer for small screens
              default: "w-64 p-4 gap-4" // Full drawer for larger screens
            }, responsive)
          }`}>
            {/* Close Button - Responsive */}
            <button 
              className={`self-end transition-colors hover:bg-gray-100 rounded ${
                getResponsiveClasses({
                  xs: "mb-1 p-1", // Smaller close button for ultra-small
                  sm: "mb-1.5 p-1.5",
                  default: "mb-2 p-2"
                }, responsive)
              }`} 
              onClick={() => setIsDrawerOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <svg 
                className={getResponsiveClasses({
                  xs: "w-4 h-4", // Smaller icon for ultra-small
                  sm: "w-5 h-5",
                  default: "w-6 h-6"
                }, responsive)} 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
            
            {/* Navigation Buttons - Icon-only for XS, with labels for larger screens */}
            <button 
              className={`rounded transition-all duration-200 flex items-center ${
                activeTab === 'network' 
                  ? 'bg-blue-100 text-blue-800 shadow-sm' 
                  : 'hover:bg-gray-50 text-gray-700'
              } ${
                getResponsiveClasses({
                  xs: "p-2 justify-center", // Icon-only centered for ultra-small
                  sm: "px-2.5 py-2 text-sm font-semibold", // Small with labels
                  default: "px-3 py-2.5 text-base font-semibold" // Default with labels
                }, responsive)
              }`} 
              onClick={() => setActiveTab('network')}
              title="Network" // Tooltip for icon-only mode
            >
              <span className={getResponsiveClasses({
                xs: "text-lg", // Larger icon for ultra-small (icon-only)
                sm: "text-base mr-1.5", // Normal icon with spacing
                default: "text-base mr-2"
              }, responsive)}>🌐</span>
              {/* Hide text on ultra-small screens */}
              <span className={getResponsiveClasses({
                xs: "hidden", // Hidden on ultra-small
                sm: "inline", // Visible on small and up
                default: "inline"
              }, responsive)}>Network</span>
            </button>
            
            <button 
              className={`rounded transition-all duration-200 flex items-center ${
                activeTab === 'projects' 
                  ? 'bg-blue-100 text-blue-800 shadow-sm' 
                  : 'hover:bg-gray-50 text-gray-700'
              } ${
                getResponsiveClasses({
                  xs: "p-2 justify-center",
                  sm: "px-2.5 py-2 text-sm font-semibold",
                  default: "px-3 py-2.5 text-base font-semibold"
                }, responsive)
              }`} 
              onClick={() => setActiveTab('projects')}
              title="Projects"
            >
              <span className={getResponsiveClasses({
                xs: "text-lg",
                sm: "text-base mr-1.5",
                default: "text-base mr-2"
              }, responsive)}>📁</span>
              <span className={getResponsiveClasses({
                xs: "hidden",
                sm: "inline",
                default: "inline"
              }, responsive)}>Projects</span>
            </button>
            
            <button 
              className={`rounded transition-all duration-200 flex items-center ${
                activeTab === 'settings' 
                  ? 'bg-blue-100 text-blue-800 shadow-sm' 
                  : 'hover:bg-gray-50 text-gray-700'
              } ${
                getResponsiveClasses({
                  xs: "p-2 justify-center",
                  sm: "px-2.5 py-2 text-sm font-semibold",
                  default: "px-3 py-2.5 text-base font-semibold"
                }, responsive)
              }`} 
              onClick={() => setActiveTab('settings')}
              title="Settings"
            >
              <span className={getResponsiveClasses({
                xs: "text-lg",
                sm: "text-base mr-1.5",
                default: "text-base mr-2"
              }, responsive)}>⚙️</span>
              <span className={getResponsiveClasses({
                xs: "hidden",
                sm: "inline",
                default: "inline"
              }, responsive)}>Settings</span>
            </button>
          </nav>
        </div>
      )}
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeTab === 'network' && (
          <>
            {/* Network Visualization - Responsive sizing */}
            <div className={`flex-1 relative ${
              getResponsiveClasses({
                xs: "min-h-[200px]", // Minimum height for ultra-small screens
                sm: "min-h-[250px]", // Slightly larger for small screens
                default: "min-h-[300px]" // Comfortable height for larger screens
              }, responsive)
            }`}>
              <NetworkVisualization
                nodes={getNodes(networkState)}
                layers={[]} // Empty layers for now
                visibleLayers={[]} // Empty visible layers for now
                selectedNodeId={getSelectedNodeId(networkState)}
                zoomLevel={zoomLevel}
                showLabels={showLabels}
                onNodeClick={onNodeClick}
                onNodeDoubleClick={onNodeClick}
                // Responsive node and text sizing
                nodeRadius={getResponsiveValue({
                  xs: 6,    // Very small nodes for ultra-small screens
                  sm: 8,    // Small nodes for phones
                  md: 10,   // Medium nodes for tablets
                  default: 12 // Default size for desktop
                }, responsive)}
                fontSize={getResponsiveValue({
                  xs: 10,   // Very small text for ultra-small screens
                  sm: 11,   // Small text for phones
                  md: 12,   // Medium text for tablets
                  default: 14 // Default text size for desktop
                }, responsive)}
                labelWidth={getResponsiveValue({
                  xs: 80,   // Narrower labels for ultra-small screens
                  sm: 100,  // Small labels for phones
                  md: 120,  // Medium labels for tablets
                  default: 140 // Default label width for desktop
                }, responsive)}
              />
            </div>
            
            {/* Scrollable Panels Area */}
            <div className={`overflow-y-auto ${
              getResponsiveClasses({
                xs: "max-h-[40vh] p-2", // Limited height with scroll for ultra-small
                sm: "max-h-[50vh] p-3", // More space for small screens
                default: "max-h-[60vh] p-4" // Generous space for larger screens
              }, responsive)
            }`}>
            {/* AI Response Panel - Responsive Card */}
            <section className={getResponsiveClasses({
              xs: "mb-2", // Reduced margin for ultra-small screens
              sm: "mb-3",
              default: "mb-4"
            }, responsive)}>
              <div className={`prose max-w-none text-slate-800 bg-slate-100 rounded-lg shadow-inner ${
                getResponsiveClasses({
                  xs: "prose-xs p-2 text-xs", // Very compact for ultra-small
                  sm: "prose-sm p-2.5 text-sm", // Small for phones
                  default: "prose-sm p-3 text-base" // Default for larger screens
                }, responsive)
              }`}>
                [AI Response Panel]
              </div>
            </section>
            
            {/* Enhancement Panels - Responsive Cards */}
            <section className={getResponsiveClasses({
              xs: "mb-2 space-y-1", // Tighter spacing for ultra-small
              sm: "mb-3 space-y-1.5",
              default: "mb-4 space-y-2"
            }, responsive)}>
              {/* Pepper Panel */}
              <details className={`bg-white rounded-lg shadow-sm border ${
                getResponsiveClasses({
                  xs: "border-orange-200",
                  default: "border-orange-300"
                }, responsive)
              }`} open>
                <summary className={`cursor-pointer select-none transition-colors hover:bg-orange-50 rounded-t-lg ${
                  getResponsiveClasses({
                    xs: "text-xs font-medium text-orange-600 p-2 flex items-center gap-1",
                    sm: "text-sm font-semibold text-orange-600 p-2.5 flex items-center gap-1.5",
                    default: "text-base font-semibold text-orange-600 p-3 flex items-center gap-2"
                  }, responsive)
                }`}>
                  <span className={getResponsiveClasses({
                    xs: "text-sm", // Smaller emoji for ultra-small
                    default: "text-base"
                  }, responsive)}>🔥</span>
                  Pepper Panel (AI Enhancements)
                </summary>
                <div className={getResponsiveClasses({
                  xs: "p-2 text-xs bg-orange-25 border-t border-orange-100",
                  sm: "p-2.5 text-sm bg-orange-25 border-t border-orange-100",
                  default: "p-3 text-base bg-orange-25 border-t border-orange-100"
                }, responsive)}>
                  [Pepper Panel Content]
                </div>
              </details>
              
              {/* Pickles Panel */}
              <details className={`bg-white rounded-lg shadow-sm border ${
                getResponsiveClasses({
                  xs: "border-green-200",
                  default: "border-green-300"
                }, responsive)
              }`}>
                <summary className={`cursor-pointer select-none transition-colors hover:bg-green-50 rounded-t-lg ${
                  getResponsiveClasses({
                    xs: "text-xs font-medium text-green-700 p-2 flex items-center gap-1",
                    sm: "text-sm font-semibold text-green-700 p-2.5 flex items-center gap-1.5",
                    default: "text-base font-semibold text-green-700 p-3 flex items-center gap-2"
                  }, responsive)
                }`}>
                  <span className={getResponsiveClasses({
                    xs: "text-sm",
                    default: "text-base"
                  }, responsive)}>📋</span>
                  Pickles Panel (Response Structure)
                </summary>
                <div className={getResponsiveClasses({
                  xs: "p-2 text-xs bg-green-25 border-t border-green-100",
                  sm: "p-2.5 text-sm bg-green-25 border-t border-green-100",
                  default: "p-3 text-base bg-green-25 border-t border-green-100"
                }, responsive)}>
                  [Pickles Panel Content]
                </div>
              </details>
              
              {/* Charms Panel */}
              <details className={`bg-white rounded-lg shadow-sm border ${
                getResponsiveClasses({
                  xs: "border-purple-200",
                  default: "border-purple-300"
                }, responsive)
              }`}>
                <summary className={`cursor-pointer select-none transition-colors hover:bg-purple-50 rounded-t-lg ${
                  getResponsiveClasses({
                    xs: "text-xs font-medium text-purple-700 p-2 flex items-center gap-1",
                    sm: "text-sm font-semibold text-purple-700 p-2.5 flex items-center gap-1.5",
                    default: "text-base font-semibold text-purple-700 p-3 flex items-center gap-2"
                  }, responsive)
                }`}>
                  <span className={getResponsiveClasses({
                    xs: "text-sm",
                    default: "text-base"
                  }, responsive)}>✨</span>
                  Charms Panel (Enhanced Prompt)
                </summary>
                <div className={getResponsiveClasses({
                  xs: "p-2 text-xs bg-purple-25 border-t border-purple-100",
                  sm: "p-2.5 text-sm bg-purple-25 border-t border-purple-100",
                  default: "p-3 text-base bg-purple-25 border-t border-purple-100"
                }, responsive)}>
                  [Charms Panel Content]
                </div>
              </details>
            </section>
            </div>
          </>
        )}
        {activeTab === 'projects' && (
          <div className="p-4 text-slate-700">[Projects View Placeholder]</div>
        )}
        {activeTab === 'settings' && (
          <div className="p-4 text-slate-700">[Settings View Placeholder]</div>
        )}
      </main>
      
      {/* Bottom Panel Navigation - Mobile-First UX */}
      {activeTab === 'network' && (
        <div className={`bg-white border-t shadow-lg ${
          getResponsiveClasses({
            xs: "pb-1", // Minimal padding for ultra-small
            sm: "pb-2",
            default: "pb-3"
          }, responsive)
        }`}>
          {/* Quick Action Buttons - Ultra Compact for Mobile */}
          <div className={`flex justify-around items-center border-b border-gray-100 ${
            getResponsiveClasses({
              xs: "py-0.5 px-0.5", // Ultra-compact for very small screens
              sm: "py-1 px-1", // Still compact for small screens
              md: "py-2 px-2", // Medium spacing for tablets
              default: "py-3 px-4" // Full spacing for desktop
            }, responsive)
          }`}>
            {/* Pepper Panel Toggle - Ultra Compact */}
            <button 
              className={`flex flex-col items-center transition-all duration-200 rounded ${
                getResponsiveClasses({
                  xs: "p-0.5 min-w-[36px] max-w-[40px]", // Ultra-compact for very small
                  sm: "p-1 min-w-[40px] max-w-[48px]", // Compact for small
                  md: "p-1.5 min-w-[48px] max-w-[56px]", // Medium for tablets
                  default: "p-2 min-w-[56px] max-w-[64px]" // Full for desktop
                }, responsive)
              } hover:bg-orange-50 active:bg-orange-100`}
              title="AI Enhancements"
            >
              <span className={getResponsiveClasses({
                xs: "text-sm mb-0", // Much smaller icon, no margin for ultra-small
                sm: "text-base mb-0.5", // Small icon with tiny margin
                md: "text-lg mb-0.5", // Medium icon
                default: "text-xl mb-1" // Full size icon
              }, responsive)}>🔥</span>
              <span className={getResponsiveClasses({
                xs: "text-[10px] font-medium text-orange-600 leading-tight", // Tiny text for ultra-small
                sm: "text-xs font-medium text-orange-600", // Small text
                md: "text-sm font-semibold text-orange-600", // Medium text
                default: "text-base font-semibold text-orange-600" // Full text
              }, responsive)}>Pepper</span>
            </button>
            
            {/* Pickles Panel Toggle - Ultra Compact */}
            <button 
              className={`flex flex-col items-center transition-all duration-200 rounded ${
                getResponsiveClasses({
                  xs: "p-0.5 min-w-[36px] max-w-[40px]",
                  sm: "p-1 min-w-[40px] max-w-[48px]",
                  md: "p-1.5 min-w-[48px] max-w-[56px]",
                  default: "p-2 min-w-[56px] max-w-[64px]"
                }, responsive)
              } hover:bg-green-50 active:bg-green-100`}
              title="Response Structure"
            >
              <span className={getResponsiveClasses({
                xs: "text-sm mb-0",
                sm: "text-base mb-0.5",
                md: "text-lg mb-0.5",
                default: "text-xl mb-1"
              }, responsive)}>📋</span>
              <span className={getResponsiveClasses({
                xs: "text-[10px] font-medium text-green-700 leading-tight",
                sm: "text-xs font-medium text-green-700",
                md: "text-sm font-semibold text-green-700",
                default: "text-base font-semibold text-green-700"
              }, responsive)}>Pickles</span>
            </button>
            
            {/* Charms Panel Toggle - Ultra Compact */}
            <button 
              className={`flex flex-col items-center transition-all duration-200 rounded ${
                getResponsiveClasses({
                  xs: "p-0.5 min-w-[36px] max-w-[40px]",
                  sm: "p-1 min-w-[40px] max-w-[48px]",
                  md: "p-1.5 min-w-[48px] max-w-[56px]",
                  default: "p-2 min-w-[56px] max-w-[64px]"
                }, responsive)
              } hover:bg-purple-50 active:bg-purple-100`}
              title="Enhanced Prompt"
            >
              <span className={getResponsiveClasses({
                xs: "text-sm mb-0",
                sm: "text-base mb-0.5",
                md: "text-lg mb-0.5",
                default: "text-xl mb-1"
              }, responsive)}>✨</span>
              <span className={getResponsiveClasses({
                xs: "text-[10px] font-medium text-purple-700 leading-tight",
                sm: "text-xs font-medium text-purple-700",
                md: "text-sm font-semibold text-purple-700",
                default: "text-base font-semibold text-purple-700"
              }, responsive)}>Charms</span>
            </button>
            
            {/* Quick Settings - Ultra Compact */}
            <button 
              className={`flex flex-col items-center transition-all duration-200 rounded ${
                getResponsiveClasses({
                  xs: "p-0.5 min-w-[36px] max-w-[40px]",
                  sm: "p-1 min-w-[40px] max-w-[48px]",
                  md: "p-1.5 min-w-[48px] max-w-[56px]",
                  default: "p-2 min-w-[56px] max-w-[64px]"
                }, responsive)
              } hover:bg-gray-50 active:bg-gray-100`}
              title="Quick Settings"
            >
              <span className={getResponsiveClasses({
                xs: "text-sm mb-0",
                sm: "text-base mb-0.5",
                md: "text-lg mb-0.5",
                default: "text-xl mb-1"
              }, responsive)}>⚙️</span>
              <span className={getResponsiveClasses({
                xs: "text-[10px] font-medium text-gray-600 leading-tight",
                sm: "text-xs font-medium text-gray-600",
                md: "text-sm font-semibold text-gray-600",
                default: "text-base font-semibold text-gray-600"
              }, responsive)}>Settings</span>
            </button>
          </div>
          
          {/* Sticky Input Bar - Ultra Compact */}
          <div className={`flex ${
            getResponsiveClasses({
              xs: "gap-1 p-1.5", // Ultra-compact spacing and padding
              sm: "gap-1.5 p-2", // Still compact for small
              md: "gap-2 p-2.5", // Medium spacing for tablets
              default: "gap-2 p-4" // Full spacing for desktop
            }, responsive)
          }`}>
            <input
              type="text"
              className={`flex-1 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-200 transition-all ${
                getResponsiveClasses({
                  xs: "px-2 py-1 text-xs", // Ultra-compact input for very small
                  sm: "px-2.5 py-1.5 text-sm", // Compact input for small
                  md: "px-3 py-2 text-base", // Medium input for tablets
                  default: "px-4 py-3 text-lg" // Full input for desktop
                }, responsive)
              }`}
              placeholder={getResponsiveValue({
                xs: "Message...", // Very short placeholder for ultra-small
                sm: "Type message...", // Short placeholder for small
                md: "Type your message...", // Medium placeholder
                default: "Type your message..." // Full placeholder
              }, responsive)}
            />
            <button
              className={`bg-blue-600 text-white rounded font-semibold transition-all hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-300 ${
                getResponsiveClasses({
                  xs: "px-2 py-1 text-xs min-w-[32px]", // Ultra-compact button for very small
                  sm: "px-2.5 py-1.5 text-sm min-w-[40px]", // Compact button for small
                  md: "px-3 py-2 text-base min-w-[48px]", // Medium button for tablets
                  default: "px-6 py-3 text-lg min-w-[64px]" // Full button for desktop
                }, responsive)
              }`}
            >
              <span className={getResponsiveClasses({
                xs: "hidden", // Hide text on ultra-small, show icon only
                sm: "hidden", // Hide text on small too for more space
                md: "inline", // Show text on medium and up
                default: "inline"
              }, responsive)}>Qi Go</span>
              <span className={getResponsiveClasses({
                xs: "inline text-sm", // Show smaller icon on ultra-small
                sm: "inline text-base", // Show icon on small
                md: "hidden", // Hide icon when text is shown
                default: "hidden"
              }, responsive)}>⚡</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
