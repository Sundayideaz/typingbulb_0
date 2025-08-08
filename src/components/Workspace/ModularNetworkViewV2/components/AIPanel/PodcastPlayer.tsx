import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Radio, Volume2, VolumeX, RotateCcw, ExternalLink } from 'lucide-react';
import { podcastService, PodcastSegment } from '../../../../../services/podcastService';

interface PodcastPlayerProps {
  aiResponse: string;
  isVisible: boolean;
  onClose: () => void;
}

export const PodcastPlayer: React.FC<PodcastPlayerProps> = ({
  aiResponse,
  isVisible,
  onClose
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [segments, setSegments] = useState<PodcastSegment[]>([]);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);



  const generatePodcastSegments = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const podcastSegments = await podcastService.createPodcastFromAIResponse(aiResponse);
      setSegments(podcastSegments);
    } catch (error) {
      console.error('Failed to generate podcast segments:', error);
    } finally {
      setIsLoading(false);
    }
  }, [aiResponse]);

  useEffect(() => {
    if (isVisible && aiResponse) {
      generatePodcastSegments();
    }
  }, [isVisible, aiResponse, generatePodcastSegments]);

  // Monitor playback state
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPlaying) {
        const state = podcastService.getPlaybackState();
        if (!state.isPlaying) {
          setIsPlaying(false);
        }
        if (state.currentSegmentIndex !== currentSegmentIndex) {
          setCurrentSegmentIndex(state.currentSegmentIndex);
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [isPlaying, currentSegmentIndex]);

  const handlePlay = async () => {
    if (!segments.length) return;

    try {
      setIsPlaying(true);
      setIsPaused(false);
      await podcastService.playPodcast(segments, (index) => {
        setCurrentSegmentIndex(index);
      });
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSegmentIndex(0);
    } catch (error) {
      console.error('Failed to play podcast:', error);
      setIsPlaying(false);
      setIsPaused(false);
    }
  };

  const handlePause = () => {
    if (isPlaying && !isPaused) {
      // Pause the podcast
      podcastService.pausePodcast();
      setIsPaused(true);
    } else if (isPlaying && isPaused) {
      // Resume the podcast
      podcastService.resumePodcast();
      setIsPaused(false);
    }
  };

  const handleStop = () => {
    podcastService.stopPodcast();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentSegmentIndex(0);
  };

  const handleRestart = () => {
    podcastService.restartPodcast();
    setIsPlaying(true);
    setCurrentSegmentIndex(0);
  };

  const openPodcastLibrary = () => {
    // Navigate to the podcast library page
    window.open('/podcasts', '_blank');
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    // Implement mute functionality if needed
  };



  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <Radio className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">The Lit-Up Pod</h2>

              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-xl transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Podcast Status */}
          <div className="flex items-center space-x-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${
              segments.length > 0 ? 'bg-green-500' : 'bg-gray-400'
            }`} />
            <span className="text-gray-600 dark:text-gray-400">
              {segments.length > 0 ? `${segments.length} segments ready` : 'Generating podcast...'}
            </span>
          </div>

          {/* Podcast Info */}
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              The Lit-Up Pod
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              {segments.length} segments • Financial analysis
            </p>
          </div>

          {/* Current Segment Display */}
          {segments.length > 0 && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 rounded-xl p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Segment {currentSegmentIndex + 1} of {segments.length}
              </div>
              <div className="text-gray-900 dark:text-gray-100 font-medium">
                {segments[currentSegmentIndex]?.text.substring(0, 150)}
                {segments[currentSegmentIndex]?.text.length > 150 ? '...' : ''}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={handleRestart}
              disabled={isLoading || !segments.length}
              className="p-3 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              onClick={isPlaying ? handlePause : handlePlay}
              disabled={isLoading || !segments.length}
              className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
              title={isPlaying ? (isPaused ? 'Resume' : 'Pause') : 'Play'}
            >
              {isLoading ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isPlaying && !isPaused ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </button>

            <button
              onClick={handleStop}
              disabled={isLoading || !segments.length}
              className="p-3 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
            >
              <Square className="w-5 h-5" />
            </button>

            <button
              onClick={toggleMute}
              className="p-3 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
              <span>Segment {currentSegmentIndex + 1}</span>
              <div className="flex items-center space-x-2">
                {isPaused && (
                  <span className="text-orange-500 text-xs font-medium animate-pulse">
                    ⏸️ PAUSED
                  </span>
                )}
                <span>{segments.length} total</span>
              </div>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-600 to-purple-600 h-2 rounded-full transition-all duration-300"
                style={{
                  width: segments.length > 0 ? `${((currentSegmentIndex + 1) / segments.length) * 100}%` : '0%'
                }}
              />
            </div>
          </div>

          {/* Segment List */}
          <div className="max-h-40 overflow-y-auto space-y-2">
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
              Podcast Segments
            </h4>
            {segments.map((segment, index) => (
              <div
                key={segment.id}
                className={`p-3 rounded-lg border transition-colors ${
                  index === currentSegmentIndex
                    ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700'
                    : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      segment.speaker === 'host' ? 'bg-green-500' : 'bg-blue-500'
                    }`} />
                    <span className="text-sm font-medium capitalize">
                      {segment.speaker}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">
                    Segment {index + 1}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                  {segment.text.length > 100 ? `${segment.text.substring(0, 100)}...` : segment.text}
                </p>
              </div>
            ))}
          </div>

          {/* Auto-saved Status */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                <div>
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Auto-saved to Library
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    This podcast was automatically saved when generated
                  </p>
                </div>
              </div>
              
              <button
                onClick={openPodcastLibrary}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Library</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
