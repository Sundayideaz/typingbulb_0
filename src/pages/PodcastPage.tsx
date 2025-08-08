import React, { useState, useEffect, useCallback } from 'react';
import { Play, Pause, Trash2, Heart, Search, Filter, Download, Upload, BarChart3, Radio } from 'lucide-react';
import { PodcastDatabaseSQL as PodcastDatabase, SavedPodcast } from '../services/podcastDatabaseSQL';
import { podcastService } from '../services/podcastService';

export const PodcastPage: React.FC = () => {
  const [filteredPodcasts, setFilteredPodcasts] = useState<SavedPodcast[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    favorites: false,
    company: '',
    tags: [] as string[]
  });
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [stats, setStats] = useState<{
    totalPodcasts: number;
    totalPlayCount: number;
    favoriteCount: number;
    averageDuration: number;
  } | null>(null);

  useEffect(() => {
    loadPodcasts();
    loadStats();
  }, []);

  const loadPodcasts = async () => {
    try {
      const allPodcasts = await PodcastDatabase.getAllPodcasts();
      setFilteredPodcasts(allPodcasts);
    } catch (error) {
      console.error('Failed to load podcasts:', error);
    }
  };

  const loadStats = async () => {
    try {
      const statistics = await PodcastDatabase.getStatistics();
      setStats(statistics);
    } catch (error) {
      console.error('Failed to load statistics:', error);
    }
  };

  const filterPodcasts = useCallback(async () => {
    try {
      let filtered: SavedPodcast[];

      // Search filter takes precedence
      if (searchQuery.trim()) {
        filtered = await PodcastDatabase.searchPodcasts(searchQuery);
      } else {
        // Apply other filters
        filtered = await PodcastDatabase.getFilteredPodcasts({
          favorites: selectedFilters.favorites,
          company: selectedFilters.company,
          tags: selectedFilters.tags
        });
      }

      setFilteredPodcasts(filtered);
    } catch (error) {
      console.error('Failed to filter podcasts:', error);
      setFilteredPodcasts([]);
    }
  }, [searchQuery, selectedFilters]);

  useEffect(() => {
    filterPodcasts();
  }, [filterPodcasts]);

  const handlePlayPodcast = async (podcast: SavedPodcast) => {
    if (currentlyPlaying === podcast.id) {
      // Stop current podcast
      podcastService.stopPodcast();
      setCurrentlyPlaying(null);
    } else {
      // Stop any currently playing podcast
      if (currentlyPlaying) {
        podcastService.stopPodcast();
      }

      // Create segments from the saved podcast
      const segments = [
        { id: 'intro', text: podcast.intro, speaker: 'host' as const },
        ...podcast.takeaways.map((takeaway, index) => ({
          id: `takeaway-${index}`,
          text: `Key insight number ${index + 1}: ${takeaway}`,
          speaker: 'ai' as const
        })),
        { id: 'conclusion', text: podcast.conclusion, speaker: 'host' as const }
      ];

      try {
        setCurrentlyPlaying(podcast.id);
        PodcastDatabase.recordPlayback(podcast.id);
        
        await podcastService.playPodcast(segments, (segmentIndex) => {
          console.log(`Playing segment ${segmentIndex + 1}`);
        });
        
        setCurrentlyPlaying(null);
        await loadPodcasts(); // Refresh to update play count
      } catch (err) {
        console.error('Failed to play podcast:', err);
        setCurrentlyPlaying(null);
      }
    }
  };

  const handleDeletePodcast = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this podcast?')) {
      try {
        await PodcastDatabase.deletePodcast(id);
        await loadPodcasts();
        await loadStats();
      } catch (error) {
        console.error('Failed to delete podcast:', error);
        alert('Failed to delete podcast. Please try again.');
      }
    }
  };

  const handleToggleFavorite = async (id: string) => {
    try {
      await PodcastDatabase.toggleFavorite(id);
      await loadPodcasts();
      await loadStats();
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const handleExportPodcasts = async () => {
    try {
      const exportData = await PodcastDatabase.exportPodcasts();
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qi-podcasts-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export podcasts:', error);
      alert('Failed to export podcasts. Please try again.');
    }
  };

  const handleImportPodcasts = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonData = e.target?.result as string;
        const result = await PodcastDatabase.importPodcasts(jsonData);
        
        if (result.success) {
          alert(`Successfully imported ${result.imported} podcasts!`);
          await loadPodcasts();
          await loadStats();
        } else {
          alert(`Import failed: ${result.errors.join(', ')}`);
        }
      } catch (err) {
        console.error('Import error:', err);
        alert('Failed to import podcasts. Please check the file format.');
      }
    };
    reader.readAsText(file);
  };

  const formatDuration = (minutes: number): string => {
    return `${minutes} min`;
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl">
                <Radio className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  The Lit-Up Pod Library
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Your saved breakthrough insights as podcasts
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowStats(!showStats)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Stats</span>
              </button>
              
              <button
                onClick={handleExportPodcasts}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Export</span>
              </button>
              
              <label className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Import</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportPodcasts}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Statistics Panel */}
        {showStats && stats && (
          <div className="mb-8 bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Podcast Statistics
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.totalPodcasts}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Podcasts</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.totalPlayCount}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Plays</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{stats.favoriteCount}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Favorites</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{Math.round(stats.averageDuration)}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Avg Minutes</div>
              </div>
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="mb-6 bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search podcasts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedFilters.favorites}
                  onChange={(e) => setSelectedFilters(prev => ({ ...prev, favorites: e.target.checked }))}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-gray-700 dark:text-gray-300">Favorites Only</span>
              </label>
              
              <Filter className="w-5 h-5 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Podcast List */}
        <div className="space-y-4">
          {filteredPodcasts.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
              <Radio className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                No Podcasts Found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {searchQuery ? 'Try adjusting your search terms' : 'Generate your first podcast from an AI response!'}
              </p>
            </div>
          ) : (
            filteredPodcasts.map((podcast) => (
              <div
                key={podcast.id}
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {podcast.title}
                      </h3>
                      {podcast.is_favorite && (
                        <Heart className="w-5 h-5 text-red-500 fill-current" />
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                      <span>{formatDate(podcast.created_at)}</span>
                      {podcast.duration && <span>{formatDuration(podcast.duration)}</span>}
                      <span>{podcast.play_count} plays</span>
                      {podcast.company_name && (
                        <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded">
                          {podcast.company_name}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap gap-2 mb-3">
                      {podcast.tags.map((tag) => (
                        <span
                          key={tag}
                          className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded text-xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    
                    <p className="text-gray-700 dark:text-gray-300 text-sm line-clamp-2">
                      {podcast.takeaways[0]?.substring(0, 150)}...
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => handlePlayPodcast(podcast)}
                      disabled={currentlyPlaying === podcast.id}
                      className={`p-3 rounded-xl transition-all ${
                        currentlyPlaying === podcast.id
                          ? 'bg-red-600 hover:bg-red-700 text-white'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {currentlyPlaying === podcast.id ? (
                        <Pause className="w-5 h-5" />
                      ) : (
                        <Play className="w-5 h-5" />
                      )}
                    </button>
                    
                    <button
                      onClick={() => handleToggleFavorite(podcast.id)}
                      className={`p-3 rounded-xl transition-all ${
                        podcast.is_favorite
                          ? 'bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-400'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${podcast.is_favorite ? 'fill-current' : ''}`} />
                    </button>
                    
                    <button
                      onClick={() => handleDeletePodcast(podcast.id)}
                      className="p-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900 hover:text-red-600 dark:hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
