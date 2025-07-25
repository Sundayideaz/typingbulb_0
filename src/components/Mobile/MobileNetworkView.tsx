import { useState, useCallback } from 'react';
import NetworkVisualization from '../Workspace/NetworkVisualization/NetworkVisualization';
import { useNetworkState } from '../../hooks/useNetworkState';
import { Node, NetworkState } from '../../types';

export default function MobileNetworkView() {
  // Placeholder state for navigation and panels
  const [activeTab, setActiveTab] = useState<'network' | 'projects' | 'settings'>('network');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Real network state for mobile
  const { networkState } = useNetworkState();
  const zoomLevel = 1;
  const showLabels = true;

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
  function hasLayers(state: NetworkState | null): state is NetworkState & { layers: NetworkState['layers'] } {
    return !!state && typeof (state as { layers?: unknown }).layers !== 'undefined' && Array.isArray((state as { layers?: unknown }).layers);
  }
  function getLayers(state: NetworkState | null): NetworkState['layers'] {
    // Only access layers with type assertion after predicate
    return hasLayers(state) ? (state as { layers: NetworkState['layers'] }).layers : [];
  }
  function hasVisibleLayers(state: NetworkState | null): state is NetworkState & { visibleLayers: string[] } {
    return !!state && typeof (state as { visibleLayers?: unknown }).visibleLayers !== 'undefined' && Array.isArray((state as { visibleLayers?: unknown }).visibleLayers);
  }
  function getVisibleLayers(state: NetworkState | null): string[] {
    return hasVisibleLayers(state) ? (state as { visibleLayers: string[] }).visibleLayers : [];
  }
  function hasSelectedNodeId(state: NetworkState | null): state is NetworkState & { selectedNodeId: string } {
    return !!state && typeof (state as { selectedNodeId?: unknown }).selectedNodeId === 'string';
  }
  function getSelectedNodeId(state: NetworkState | null): string | undefined {
    return hasSelectedNodeId(state) ? (state as { selectedNodeId: string }).selectedNodeId : undefined;
  }

  return (
    <div className="flex flex-col h-screen w-full bg-white">
      {/* AppBar/Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-700 to-purple-700 text-white shadow-md">
        <span className="font-bold text-lg">TypingBulb</span>
        <div className="flex items-center gap-4">
          {/* Hamburger menu for drawer */}
          <button className="p-2" onClick={() => setIsDrawerOpen(true)}>
            <span className="sr-only">Open menu</span>
            <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="7" width="20" height="2" rx="1"/><rect x="4" y="13" width="20" height="2" rx="1"/><rect x="4" y="19" width="20" height="2" rx="1"/></svg>
          </button>
          {/* User/Logout placeholder */}
          <button className="p-2 rounded-full bg-white/20">U</button>
        </div>
      </header>
      {/* Drawer/Tab Navigation */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setIsDrawerOpen(false)}>
          <nav className="absolute left-0 top-0 h-full w-64 bg-white shadow-lg p-4 flex flex-col gap-4">
            <button className="self-end mb-2" onClick={() => setIsDrawerOpen(false)}>
              <span className="sr-only">Close menu</span>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
            <button className={`text-left px-2 py-2 rounded ${activeTab==='network'?'bg-blue-100':''}`} onClick={()=>setActiveTab('network')}>Network</button>
            <button className={`text-left px-2 py-2 rounded ${activeTab==='projects'?'bg-blue-100':''}`} onClick={()=>setActiveTab('projects')}>Projects</button>
            <button className={`text-left px-2 py-2 rounded ${activeTab==='settings'?'bg-blue-100':''}`} onClick={()=>setActiveTab('settings')}>Settings</button>
          </nav>
        </div>
      )}
      {/* Main Content Area */}
      <main className="flex-1 overflow-auto px-2 py-1">
        {activeTab === 'network' && (
          <>
            {/* Real NetworkVisualization for mobile */}
            <div className="w-full h-52 sm:h-64 md:h-80 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg mb-4 flex items-center justify-center">
              <NetworkVisualization
                nodes={getNodes(networkState)}
                layers={getLayers(networkState)}
                visibleLayers={getVisibleLayers(networkState)}
                zoomLevel={zoomLevel}
                showLabels={showLabels}
                onNodeClick={onNodeClick}
                selectedNodeId={getSelectedNodeId(networkState)}
              />
            </div>
            {/* AI Response Panel */}
            <section className="mb-4">
              <div className="prose prose-sm max-w-none text-slate-800 bg-slate-100 rounded-lg p-3 shadow-inner">
                [AI Response Panel]
              </div>
            </section>
            {/* Enhancement Panels */}
            <section className="mb-4">
              <details className="mb-2" open>
                <summary className="font-semibold text-orange-600 cursor-pointer">🔥 Pepper Panel (AI Enhancements)</summary>
                <div className="p-2">[Pepper Panel Content]</div>
              </details>
              <details className="mb-2">
                <summary className="font-semibold text-green-700 cursor-pointer">📋 Pickles Panel (Response Structure)</summary>
                <div className="p-2">[Pickles Panel Content]</div>
              </details>
              <details>
                <summary className="font-semibold text-purple-700 cursor-pointer">✨ Charms Panel (Enhanced Prompt)</summary>
                <div className="p-2">[Charms Panel Content]</div>
              </details>
            </section>
          </>
        )}
        {activeTab === 'projects' && (
          <div className="p-4 text-slate-700">[Projects View Placeholder]</div>
        )}
        {activeTab === 'settings' && (
          <div className="p-4 text-slate-700">[Settings View Placeholder]</div>
        )}
      </main>
      {/* Sticky Input Bar (only for network tab) */}
      {activeTab === 'network' && (
        <footer className="sticky bottom-0 bg-white p-2 border-t flex gap-2">
          <input
            type="text"
            className="flex-1 rounded border px-3 py-2 text-lg"
            placeholder="Type your message..."
          />
          <button
            className="ml-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-lg font-semibold disabled:bg-blue-300"
          >
            Qi Go
          </button>
        </footer>
      )}
    </div>
  );
}
