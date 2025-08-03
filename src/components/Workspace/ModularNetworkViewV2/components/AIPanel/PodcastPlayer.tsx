import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Radio, Volume2, VolumeX, RotateCcw, Save, ExternalLink } from 'lucide-react';
import { podcastService, PodcastSegment } from '../../../../../services/podcastService';
import { PodcastDatabase } from '../../../../../services/podcastDatabase';
import { PodcastTextProcessor } from '../../../../../services/podcastTextProcessor';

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
  const [isLoading, setIsLoading] = useState(false);
  const [segments, setSegments] = useState<PodcastSegment[]>([]);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isConnectedToLiveKit, setIsConnectedToLiveKit] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [companyName, setCompanyName] = useState('');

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
      await podcastService.playPodcast(segments, (index) => {
        setCurrentSegmentIndex(index);
      });
      setIsPlaying(false);
      setCurrentSegmentIndex(0);
    } catch (error) {
      console.error('Failed to play podcast:', error);
      setIsPlaying(false);
    }
  };

  const handlePause = () => {
    if (isPlaying) {
      podcastService.pausePodcast();
      setIsPlaying(false);
    } else {
      podcastService.resumePodcast();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    podcastService.stopPodcast();
    setIsPlaying(false);
    setCurrentSegmentIndex(0);
  };

  const handleRestart = () => {
    podcastService.restartPodcast();
    setIsPlaying(true);
    setCurrentSegmentIndex(0);
  };

  const handleSavePodcast = async () => {
    try {
      const podcastScript = PodcastTextProcessor.createPodcastScript(aiResponse, companyName || undefined);
      const savedPodcast = await PodcastDatabase.savePodcast(podcastScript, companyName || undefined);
      setIsSaved(true);
      
      // Show success message
      setTimeout(() => {
        alert(`Podcast saved successfully! Title: "${savedPodcast.title}"`);
      }, 100);
    } catch (error) {
      console.error('Failed to save podcast:', error);
      alert('Failed to save podcast. Please try again.');
    }
  };

  const openPodcastLibrary = () => {
    // This would navigate to the podcast page
    // For now, just show an alert
    alert('Podcast library feature - navigate to /podcasts page');
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    // Implement mute functionality if needed
  };

  const connectToLiveKit = async () => {
    try {
      // In a real implementation, you would get these from your backend
      const config = {
        wsUrl: 'wss://your-livekit-server.com',
        token: 'your-jwt-token',
        roomName: 'qi-podcast-room',
        participantName: 'qi-response-host'
      };
      
      await podcastService.connectToRoom(config);
      setIsConnectedToLiveKit(true);
    } catch (error) {
      console.error('Failed to connect to LiveKit:', error);
    }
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
                <h2 className="text-xl font-bold">Qi Response Podcast</h2>
                <p className="text-white/80 text-sm">AI-Generated Financial Analysis</p>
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
          {/* LiveKit Connection Status */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${isConnectedToLiveKit ? 'bg-green-500' : 'bg-gray-400'}`} />
              <span className="text-sm font-medium">
                {isConnectedToLiveKit ? 'Connected to LiveKit' : 'Not connected'}
              </span>
            </div>
            {!isConnectedToLiveKit && (
              <button
                onClick={connectToLiveKit}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                Connect to LiveKit
              </button>
            )}
          </div>

          {/* Podcast Info */}
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Financial Analysis Podcast
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              {segments.length} segments • AI-generated content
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
            >
              {isLoading ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isPlaying ? (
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
              <span>{segments.length} total</span>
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
                  {segment.text.substring(0, 100)}...
                </p>
              </div>
            ))}
          </div>

          {/* Save Podcast Section */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6 space-y-4">
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
              Save Podcast
            </h4>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Company Name (Optional)
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Apple Inc."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleSavePodcast}
                  disabled={isSaved || isLoading}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    isSaved
                      ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  } disabled:opacity-50`}
                >
                  <div className="flex items-center justify-center space-x-2">
                    <Save className="w-4 h-4" />
                    <span>{isSaved ? 'Saved!' : 'Save Podcast'}</span>
                  </div>
                </button>
                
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
    </div>
  );
};
