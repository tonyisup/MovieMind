import { useState, useEffect, useCallback } from 'react';
import { Brain, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

import { CameraPreview } from '@/components/camera-preview';
import { RealTimePredictions } from '@/components/real-time-predictions';
import { AnalysisMetrics } from '@/components/analysis-metrics';
import { SettingsPanel } from '@/components/settings-panel';
import { PermissionsModal } from '@/components/permissions-modal';

import { useMediaStream } from '@/hooks/use-media-stream';
import { useWebSocket } from '@/hooks/use-websocket';
import { useFacialDetection } from '@/hooks/use-facial-detection';
import { useAudioAnalysis } from '@/hooks/use-audio-analysis';

import type { AnalysisSession, Prediction, Emotion, Sentiment, Engagement } from '@shared/schema';

export default function MovieAnalyzer() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Component state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number>(0);
  const [sessionDuration, setSessionDuration] = useState(0);
  
  // Settings state
  const [audioAnalysisEnabled, setAudioAnalysisEnabled] = useState(true);
  const [facialDetectionEnabled, setFacialDetectionEnabled] = useState(true);
  const [predictionSensitivity, setPredictionSensitivity] = useState<'low' | 'medium' | 'high'>('medium');

  // Media stream hook
  const { stream, error: streamError, requestStream, stopStream, toggleAudio } = useMediaStream({
    video: { facingMode: 'user' },
    audio: true,
  });

  // WebSocket hook
  const { isConnected, sendMessage } = useWebSocket(sessionId || '', {
    onMessage: (data) => {
      if (data.type === 'predictionUpdate') {
        queryClient.invalidateQueries({ queryKey: ['/api/sessions', sessionId, 'predictions'] });
      }
    },
  });

  // Analysis hooks
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const { analysis: facialAnalysis } = useFacialDetection(videoElement, facialDetectionEnabled && isRecording);
  const { analysis: audioAnalysis } = useAudioAnalysis(stream, audioAnalysisEnabled && isRecording);

  // Set video element reference after component mounts
  useEffect(() => {
    const findVideoElement = () => {
      const video = document.querySelector('video') as HTMLVideoElement;
      if (video) {
        setVideoElement(video);
      } else {
        // Retry finding video element
        setTimeout(findVideoElement, 100);
      }
    };
    
    if (stream) {
      findVideoElement();
    }

    // Listen for custom video ready event
    const handleVideoReady = (event: any) => {
      if (event.detail) {
        setVideoElement(event.detail);
      }
    };

    window.addEventListener('videoReady', handleVideoReady);
    return () => {
      window.removeEventListener('videoReady', handleVideoReady);
    };
  }, [stream]);

  // Session duration timer
  useEffect(() => {
    let interval: number;
    if (isRecording && sessionStartTime) {
      interval = window.setInterval(() => {
        setSessionDuration(Math.floor((Date.now() - sessionStartTime) / 1000));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, sessionStartTime]);

  // API queries
  const { data: session } = useQuery<AnalysisSession>({
    queryKey: ['/api/sessions', sessionId],
    enabled: !!sessionId,
  });

  const { data: predictions = [] } = useQuery<Prediction[]>({
    queryKey: ['/api/sessions', sessionId, 'predictions'],
    enabled: !!sessionId,
    refetchInterval: false, // DISABLED: No automatic polling to save data
    staleTime: 30000, // Cache for 30 seconds
  });

  // API mutations
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/sessions', {
        userId: 'anonymous',
      });
      return response.json();
    },
    onSuccess: (session: AnalysisSession) => {
      setSessionId(session.id);
      setSessionStartTime(Date.now());
      queryClient.setQueryData(['/api/sessions', session.id], session);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create analysis session',
        variant: 'destructive',
      });
    },
  });

  const createPredictionMutation = useMutation({
    mutationFn: async (predictionData: {
      emotion: Emotion;
      sentiment: Sentiment;
      predictionText: string;
      confidence: number;
      facialExpression?: string;
      audioSentiment?: string;
      engagementLevel?: string;
    }) => {
      const response = await apiRequest('POST', '/api/predictions', {
        sessionId,
        ...predictionData,
      });
      return response.json();
    },
    onSuccess: (newPrediction) => {
      // Immediately update the cache with the new prediction - NO invalidation to prevent refetching
      queryClient.setQueryData(['/api/sessions', sessionId, 'predictions'], (oldData: Prediction[] | undefined) => {
        const currentPredictions = oldData || [];
        return [newPrediction, ...currentPredictions];
      });
      // REMOVED: queryClient.invalidateQueries to prevent excessive API calls
    },
  });

  // Generate predictions based on analysis - with throttling
  const generatePrediction = useCallback(() => {
    if (!isRecording || !sessionId) return;
    
    // THROTTLE: Prevent multiple simultaneous predictions
    if (createPredictionMutation.isPending) {
      console.log('Skipping prediction - previous one still in progress');
      return;
    }

    const emotion = facialAnalysis?.emotion || 'neutral';
    const sentiment = audioAnalysis?.sentiment || 'neutral';
    const confidence = Math.min(
      ((facialAnalysis?.confidence || 50) + (audioAnalysis?.confidence || 50)) / 2,
      99
    );

    const predictionTexts = {
      happy: ['You\'re enjoying this!', 'This scene is making you smile!', 'You seem delighted!'],
      sad: ['This is making you emotional', 'You seem moved by this scene', 'Touching moment detected'],
      surprised: ['That caught you off guard!', 'Unexpected plot twist reaction!', 'You look amazed!'],
      neutral: ['Neutral reaction', 'Calm and focused', 'Steady engagement'],
      angry: ['This scene is frustrating you', 'You seem annoyed', 'Strong negative reaction'],
      fearful: ['Suspenseful moment!', 'You look tense', 'Nerve-wracking scene'],
      disgusted: ['Not impressed', 'This doesn\'t appeal to you', 'Negative reaction detected'],
      confused: ['You look confused about what\'s happening', 'This plot is puzzling you', 'You seem lost in the storyline'],
      disbelief: ['You can\'t believe what just happened!', 'That\'s hard to accept', 'Your disbelief is showing'],
      contempt: ['You seem unimpressed', 'That was beneath your expectations', 'You\'re showing disdain'],
      bored: ['This isn\'t holding your attention', 'You seem disengaged', 'Waiting for something interesting'],
      amused: ['You find this entertaining', 'That\'s amusing you', 'You\'re clearly entertained'],
      excited: ['You\'re getting excited!', 'This is building anticipation', 'You\'re on the edge of your seat!'],
      worried: ['You look concerned', 'This is making you anxious', 'You\'re worried about what\'s next'],
      skeptical: ['You\'re not buying this', 'That seems doubtful to you', 'You\'re questioning the story'],
      impressed: ['That impressed you!', 'You\'re clearly impressed', 'That exceeded your expectations'],
      shocked: ['You\'re completely shocked!', 'That was totally unexpected!', 'Your shock is evident'],
      frustrated: ['This is frustrating you', 'You seem annoyed by this', 'Your patience is being tested'],
    };

    const texts = predictionTexts[emotion] || predictionTexts.neutral;
    const predictionText = texts[Math.floor(Math.random() * texts.length)];

    const engagementLevel: Engagement = confidence > 80 ? 'very-high' : confidence > 60 ? 'high' : confidence > 40 ? 'medium' : 'low';


    
    createPredictionMutation.mutate({
      emotion,
      sentiment,
      predictionText,
      confidence: Math.round(confidence),
      facialExpression: emotion,
      audioSentiment: sentiment,
      engagementLevel,
    });
  }, [isRecording, sessionId, facialAnalysis, audioAnalysis, createPredictionMutation]);

  // Generate predictions based on sensitivity setting - optimized for data usage
  useEffect(() => {
    if (!isRecording || !sessionId) return;

    // SUPER OPTIMIZED: Very long intervals for minimal data usage
    const intervals = {
      low: 60000,   // Every 60 seconds (120 predictions for 2-hour movie) 
      medium: 45000, // Every 45 seconds (160 predictions for 2-hour movie)
      high: 30000,   // Every 30 seconds (240 predictions for 2-hour movie)
    };
    
    console.log(`DATA OPTIMIZED: Using ${predictionSensitivity} sensitivity with ${intervals[predictionSensitivity]}ms interval`);

    // SINGLE TIMER: Only one prediction generation timer
    let timeoutId: number;
    let intervalId: number;
    
    // Generate first prediction after 5 seconds
    timeoutId = window.setTimeout(() => {
      generatePrediction();
      // Then start the interval
      intervalId = window.setInterval(generatePrediction, intervals[predictionSensitivity]);
    }, 5000);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isRecording, predictionSensitivity, sessionId]); // REMOVED generatePrediction from deps to prevent recreation

  // Event handlers
  const handleRequestPermissions = async () => {
    setShowPermissionsModal(false);
    try {
      await requestStream();
    } catch (error) {
      toast({
        title: 'Permission Denied',
        description: 'Camera and microphone access is required for analysis',
        variant: 'destructive',
      });
    }
  };

  const handleToggleRecording = () => {
    if (!stream) {
      setShowPermissionsModal(true);
      return;
    }

    if (!isRecording) {
      // Start recording
      if (!sessionId) {
        createSessionMutation.mutate();
      }
      setIsRecording(true);
    } else {
      // Stop recording
      setIsRecording(false);
    }
  };

  const handleToggleMute = () => {
    setIsMuted(!isMuted);
    toggleAudio();
  };

  const handleFlipCamera = async () => {
    // For now, just restart stream (camera flip would require more complex logic)
    stopStream();
    setTimeout(() => requestStream(), 100);
  };

  const handleExportSession = () => {
    if (session && Array.isArray(predictions) && predictions.length > 0) {
      const exportData = {
        session,
        predictions,
        summary: {
          totalPredictions: predictions.length,
          averageConfidence: predictions.reduce((sum: number, p: Prediction) => sum + p.confidence, 0) / predictions.length,
          sessionDuration,
          dominantEmotion: predictions.reduce((acc: Record<string, number>, p: Prediction) => {
            acc[p.emotion] = (acc[p.emotion] || 0) + 1;
            return acc;
          }, {} as Record<string, number>),
        },
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `movie-analysis-${session.id}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: 'Session Exported',
        description: 'Your analysis data has been downloaded',
      });
    }
  };

  const currentPrediction = Array.isArray(predictions) && predictions.length > 0 ? predictions[0] : null;
  const recentPredictions = Array.isArray(predictions) ? predictions.slice(1, 4) : [];

  return (
    <div className="bg-slate-900 text-white min-h-screen">
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700/50 sticky top-0 z-50">
        <div className="max-w-sm mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <Brain className="text-white w-4 h-4" />
            </div>
            <h1 className="text-lg font-semibold">MovieMind</h1>
          </div>
          <div className="flex items-center space-x-2" data-testid="recording-status">
            <div className={`recording-indicator w-2 h-2 rounded-full ${isRecording ? 'bg-danger' : 'bg-muted'}`}></div>
            <span className="text-xs text-slate-300">{isRecording ? 'Live' : 'Idle'}</span>
          </div>
        </div>
      </header>

      <main className="max-w-sm mx-auto px-4 py-6 space-y-6">
        {/* Camera Preview */}
        <CameraPreview
          stream={stream}
          isRecording={isRecording}
          isMuted={isMuted}
          onToggleRecording={handleToggleRecording}
          onToggleMute={handleToggleMute}
          onFlipCamera={handleFlipCamera}
          facialDetectionEnabled={facialDetectionEnabled}
        />

        {/* Real-time Predictions */}
        <RealTimePredictions
          currentPrediction={currentPrediction}
          recentPredictions={recentPredictions}
          isProcessing={isRecording && isConnected}
        />

        {/* Analysis Metrics */}
        <AnalysisMetrics
          session={session || null}
          predictions={Array.isArray(predictions) ? predictions : []}
          sessionDuration={sessionDuration}
        />

        {/* Settings Panel */}
        <SettingsPanel
          audioAnalysisEnabled={audioAnalysisEnabled}
          facialDetectionEnabled={facialDetectionEnabled}
          predictionSensitivity={predictionSensitivity}
          onToggleAudioAnalysis={setAudioAnalysisEnabled}
          onToggleFacialDetection={setFacialDetectionEnabled}
          onChangePredictionSensitivity={setPredictionSensitivity}
        />
      </main>

      {/* Floating Export Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          size="icon"
          className="w-14 h-14 rounded-full shadow-xl bg-primary hover:bg-indigo-600"
          onClick={handleExportSession}
          disabled={!session || !Array.isArray(predictions) || predictions.length === 0}
          data-testid="button-export-session"
        >
          <Download className="h-6 w-6" />
        </Button>
      </div>

      {/* Permissions Modal */}
      <PermissionsModal
        open={showPermissionsModal}
        onClose={() => setShowPermissionsModal(false)}
        onRequestPermissions={handleRequestPermissions}
      />

      {/* Error handling */}
      {streamError && (
        <div className="fixed bottom-20 left-4 right-4 bg-danger/90 backdrop-blur-sm rounded-lg p-4 text-white text-sm">
          <strong>Error:</strong> {streamError}
        </div>
      )}
    </div>
  );
}
