import { useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, Mic, MicOff, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFacialDetection } from '@/hooks/use-facial-detection';

interface CameraPreviewProps {
  stream: MediaStream | null;
  isRecording: boolean;
  isMuted: boolean;
  onToggleRecording: () => void;
  onToggleMute: () => void;
  onFlipCamera: () => void;
  facialDetectionEnabled: boolean;
}

export function CameraPreview({
  stream,
  isRecording,
  isMuted,
  onToggleRecording,
  onToggleMute,
  onFlipCamera,
  facialDetectionEnabled,
}: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { analysis } = useFacialDetection(videoRef.current, facialDetectionEnabled);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      // Trigger a custom event to notify when video is ready
      videoRef.current.addEventListener('loadedmetadata', () => {
        window.dispatchEvent(new CustomEvent('videoReady', { detail: videoRef.current }));
      });
    }
  }, [stream]);

  return (
    <section className="relative">
      <div className="aspect-[4/3] bg-slate-800 rounded-2xl overflow-hidden relative border border-slate-700/50">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          autoPlay
          muted
          playsInline
          data-testid="camera-preview"
        />
        
        {/* Camera overlay indicators */}
        <div className="absolute top-4 left-4 flex items-center space-x-2">
          <div className="bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 flex items-center space-x-2">
            <div className="w-2 h-2 bg-success rounded-full" data-testid="camera-status-indicator"></div>
            <span className="text-xs font-medium">Camera Active</span>
          </div>
        </div>
        
        <div className="absolute top-4 right-4 flex items-center space-x-2">
          <div className="bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 flex items-center space-x-2">
            {isMuted ? (
              <MicOff className="text-danger w-3 h-3" />
            ) : (
              <Mic className="text-success w-3 h-3" />
            )}
            <span className="text-xs font-medium" data-testid="audio-status">
              {isMuted ? 'Muted' : 'Audio'}
            </span>
          </div>
        </div>

        {/* Facial detection overlay */}
        {analysis && facialDetectionEnabled && (
          <div className="absolute inset-0 pointer-events-none">
            <div 
              className="absolute border-2 border-primary/60 rounded-lg"
              style={{
                top: `${(analysis.boundingBox?.y || 0) / (videoRef.current?.videoHeight || 1) * 100}%`,
                left: `${(analysis.boundingBox?.x || 0) / (videoRef.current?.videoWidth || 1) * 100}%`,
                width: `${(analysis.boundingBox?.width || 0) / (videoRef.current?.videoWidth || 1) * 100}%`,
                height: `${(analysis.boundingBox?.height || 0) / (videoRef.current?.videoHeight || 1) * 100}%`,
              }}
              data-testid="face-detection-box"
            >
              <div className="absolute -top-6 left-0 bg-primary text-white text-xs px-2 py-1 rounded">
                <span data-testid="detected-emotion">{analysis.emotion}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Camera controls */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center space-x-4">
        <Button
          size="icon"
          variant="outline"
          className="w-12 h-12 bg-slate-700/80 backdrop-blur-sm border-slate-600 hover:bg-slate-600/80"
          onClick={onFlipCamera}
          data-testid="button-flip-camera"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        
        <Button
          size="icon"
          className={cn(
            "w-16 h-16 rounded-full relative transition-colors",
            isRecording 
              ? "bg-danger hover:bg-red-600" 
              : "bg-primary hover:bg-indigo-600"
          )}
          onClick={onToggleRecording}
          data-testid="button-toggle-recording"
        >
          <div className={cn(
            "transition-all duration-200",
            isRecording 
              ? "w-6 h-6 bg-white rounded-sm" 
              : "w-6 h-6 bg-white rounded-full"
          )} />
          {isRecording && (
            <div className="absolute inset-0 rounded-full border-4 border-white/20 pulse-ring"></div>
          )}
        </Button>
        
        <Button
          size="icon"
          variant="outline"
          className="w-12 h-12 bg-slate-700/80 backdrop-blur-sm border-slate-600 hover:bg-slate-600/80"
          onClick={onToggleMute}
          data-testid="button-toggle-mute"
        >
          {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
      </div>
    </section>
  );
}
