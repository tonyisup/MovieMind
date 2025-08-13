import { useState, useEffect, useCallback } from 'react';

interface UseMediaStreamOptions {
  video?: boolean | MediaTrackConstraints;
  audio?: boolean | MediaTrackConstraints;
}

export function useMediaStream(options: UseMediaStreamOptions = {}) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const requestStream = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Media devices not supported');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: options.video ?? { facingMode: 'user' },
        audio: options.audio ?? true,
      });

      setStream(mediaStream);
      setHasPermission(true);
    } catch (err) {
      console.error('Error accessing media devices:', err);
      setError(err instanceof Error ? err.message : 'Failed to access camera/microphone');
      setHasPermission(false);
    } finally {
      setIsLoading(false);
    }
  }, [options.video, options.audio]);

  const stopStream = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const toggleVideo = useCallback(() => {
    if (stream) {
      const videoTracks = stream.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
    }
  }, [stream]);

  const toggleAudio = useCallback(() => {
    if (stream) {
      const audioTracks = stream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
    }
  }, [stream]);

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  return {
    stream,
    error,
    isLoading,
    hasPermission,
    requestStream,
    stopStream,
    toggleVideo,
    toggleAudio,
  };
}
