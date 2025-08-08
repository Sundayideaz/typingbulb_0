import { Room, RoomEvent, Track, RemoteParticipant, RemoteTrackPublication, LocalParticipant } from 'livekit-client';

export interface PodcastConfig {
  wsUrl: string;
  token: string;
  roomName: string;
  participantName: string;
}

export interface PodcastSegment {
  id: string;
  text: string;
  speaker: 'host' | 'ai';
  duration?: number;
  audioUrl?: string;
}

export class PodcastService {
  private room: Room | null = null;
  private isConnected = false;
  private isPlaying = false;
  private isPaused = false;
  private currentSegmentIndex = 0;
  private segments: PodcastSegment[] = [];
  private onSegmentChange?: (index: number) => void;

  constructor() {
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      speechSynthesis.onvoiceschanged = () => {
        console.log('Voices loaded:', speechSynthesis.getVoices().length);
      };
    }
  }

  async connectToRoom(config: PodcastConfig): Promise<void> {
    try {
      this.room = new Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
          resolution: { width: 1280, height: 720 },
        },
      });

      this.setupRoomEventListeners();

      await this.room.connect(config.wsUrl, config.token);
      this.isConnected = true;
      
      console.log('Connected to LiveKit room:', config.roomName);
    } catch (error) {
      console.error('Failed to connect to LiveKit room:', error);
      throw error;
    }
  }

  private setupRoomEventListeners() {
    if (!this.room) return;

    this.room.on(RoomEvent.Connected, () => {
      console.log('Connected to podcast room');
    });

    this.room.on(RoomEvent.Disconnected, () => {
      console.log('Disconnected from podcast room');
      this.isConnected = false;
    });

    this.room.on(RoomEvent.ParticipantConnected, (participant: RemoteParticipant) => {
      console.log('Participant connected:', participant.identity);
    });

    this.room.on('trackSubscribed', (track: Track, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
      console.log('Track subscribed:', track.kind, 'from participant:', participant.identity, 'publication:', publication.trackSid);
      if (track.kind === 'audio') {
        const audioElement = track.attach() as HTMLAudioElement;
        audioElement.play();
      }
    });
  }

  async convertTextToSpeech(text: string, voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer' = 'alloy'): Promise<string> {
    try {
      // Using Web Speech API as a fallback for text-to-speech
      if ('speechSynthesis' in window) {
        return this.synthesizeSpeechWeb(text, voice);
      }
      
      // For production, you would integrate with OpenAI TTS API or ElevenLabs
      // This is a placeholder for the actual TTS service
      console.warn('TTS service not implemented, using Web Speech API');
      return this.synthesizeSpeechWeb(text, voice);
    } catch (error) {
      console.error('Text-to-speech conversion failed:', error);
      throw error;
    }
  }

  private async synthesizeSpeechWeb(text: string, voice: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!('speechSynthesis' in window)) {
        reject(new Error('Speech synthesis not supported'));
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const voices = speechSynthesis.getVoices();
      
      // Try to find a suitable voice
      const selectedVoice = voices.find(v => 
        v.name.toLowerCase().includes(voice) || 
        v.name.toLowerCase().includes('english')
      ) || voices[0];

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onend = () => {
        resolve('speech-completed');
      };

      utterance.onerror = (error) => {
        reject(error);
      };

      speechSynthesis.speak(utterance);
    });
  }

  async createPodcastFromAIResponse(aiResponse: string, companyName?: string): Promise<PodcastSegment[]> {
    try {
      // Import the text processor dynamically to avoid circular dependencies
      const { PodcastTextProcessor } = await import('./podcastTextProcessor');
      
      // Create optimized podcast script with LLM enhancement
      const podcastScript = await PodcastTextProcessor.createPodcastScript(aiResponse, companyName);
      
      // Validate the podcast script structure
      if (!podcastScript || !podcastScript.takeaways || !Array.isArray(podcastScript.takeaways)) {
        throw new Error('Invalid podcast script structure received');
      }
      
      const segments: PodcastSegment[] = [];
      
      // Simple, clean podcast structure without fake music
      
      // Host intro
      if (podcastScript.intro) {
        segments.push({
          id: 'intro',
          text: podcastScript.intro,
          speaker: 'host'
        });
      }

      // Main content segments
      podcastScript.takeaways.forEach((takeaway: string, index: number) => {
        segments.push({
          id: `takeaway-${index}`,
          text: takeaway,
          speaker: 'ai'
        });
      });

      // Conclusion
      if (podcastScript.conclusion) {
        segments.push({
          id: 'conclusion',
          text: podcastScript.conclusion,
          speaker: 'host'
        });
      }

      return segments;
    } catch (error) {
      console.error('Error creating podcast from AI response:', error);
      // Return fallback segments
      return [
        {
          id: 'fallback',
          text: 'Welcome to The Lit-Up Pod. We encountered an issue generating the podcast content. Please try again.',
          speaker: 'host'
        }
      ];
    }
  }



  async playPodcast(segments: PodcastSegment[], onSegmentChange?: (index: number) => void): Promise<void> {
    this.segments = segments;
    this.onSegmentChange = onSegmentChange;
    this.currentSegmentIndex = 0;
    this.isPlaying = true;
    this.isPaused = false;

    return this.playNextSegment();
  }

  private async playNextSegment(): Promise<void> {
    if (!this.isPlaying || this.currentSegmentIndex >= this.segments.length) {
      this.isPlaying = false;
      return;
    }

    const segment = this.segments[this.currentSegmentIndex];
    
    if (this.onSegmentChange) {
      this.onSegmentChange(this.currentSegmentIndex);
    }

    try {
      console.log(`Playing segment ${this.currentSegmentIndex + 1}: ${segment.id}`);
      await this.speakText(segment.text);
      
      if (this.isPlaying) {
        this.currentSegmentIndex++;
        // Small pause between segments
        await this.pause(800);
        return this.playNextSegment();
      }
    } catch (error) {
      console.error(`Failed to play segment ${segment.id}:`, error);
      this.currentSegmentIndex++;
      if (this.isPlaying) {
        return this.playNextSegment();
      }
    }
  }

  private speakText(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!('speechSynthesis' in window)) {
        reject(new Error('Speech synthesis not supported'));
        return;
      }

      // Clean text for better speech
      const cleanText = text
        .replace(/[*#-]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      // Get available voices
      const voices = speechSynthesis.getVoices();
      const englishVoice = voices.find(voice => 
        voice.lang.startsWith('en') && voice.name.includes('Google')
      ) || voices.find(voice => voice.lang.startsWith('en')) || voices[0];
      
      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onend = () => {
        resolve();
      };

      utterance.onerror = (error) => {
        console.error('Speech synthesis error:', error);
        reject(error);
      };

      speechSynthesis.speak(utterance);
    });
  }

  pausePodcast(): void {
    if (this.isPlaying && !this.isPaused) {
      this.isPaused = true;
      if ('speechSynthesis' in window) {
        speechSynthesis.pause();
      }
    }
  }

  resumePodcast(): void {
    if (this.isPaused) {
      this.isPaused = false;
      if ('speechSynthesis' in window) {
        speechSynthesis.resume();
      }
    }
  }

  stopPodcast(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.currentSegmentIndex = 0;
    
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }
  }

  restartPodcast(): void {
    this.stopPodcast();
    if (this.segments.length > 0) {
      this.playPodcast(this.segments, this.onSegmentChange);
    }
  }

  private pause(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getPlaybackState() {
    return {
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      currentSegmentIndex: this.currentSegmentIndex,
      totalSegments: this.segments.length
    };
  }

  async disconnect(): Promise<void> {
    if (this.room && this.isConnected) {
      await this.room.disconnect();
      this.room = null;
      this.isConnected = false;
    }
  }

  isRoomConnected(): boolean {
    return this.isConnected;
  }

  getRoomParticipants(): (LocalParticipant | RemoteParticipant)[] {
    if (!this.room) return [];
    return [this.room.localParticipant, ...Array.from(this.room.remoteParticipants.values())];
  }
}

// Singleton instance
export const podcastService = new PodcastService();
