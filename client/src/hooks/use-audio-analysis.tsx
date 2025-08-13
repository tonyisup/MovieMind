import { useState, useEffect, useCallback, useRef } from 'react';
import type { Sentiment } from '@shared/schema';

interface AudioAnalysis {
  volume: number;
  sentiment: Sentiment;
  confidence: number;
  frequency: number;
}

export function useAudioAnalysis(stream: MediaStream | null, enabled: boolean = true) {
  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const analyzerRef = useRef<AnalyserNode>();
  const audioContextRef = useRef<AudioContext>();
  const animationFrameRef = useRef<number>();

  const startAnalysis = useCallback(() => {
    if (!stream || !enabled) return;

    try {
      // Create audio context and analyzer
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioContext = audioContextRef.current;
      
      const source = audioContext.createMediaStreamSource(stream);
      const analyzer = audioContext.createAnalyser();
      
      analyzer.fftSize = 256;
      source.connect(analyzer);
      
      analyzerRef.current = analyzer;
      setIsAnalyzing(true);

      const dataArray = new Uint8Array(analyzer.frequencyBinCount);

      const analyzeAudio = () => {
        if (!analyzer) return;

        analyzer.getByteFrequencyData(dataArray);

        // Calculate volume level
        const volume = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length / 255;

        // Calculate dominant frequency
        let maxIndex = 0;
        let maxValue = 0;
        for (let i = 0; i < dataArray.length; i++) {
          if (dataArray[i] > maxValue) {
            maxValue = dataArray[i];
            maxIndex = i;
          }
        }
        const frequency = (maxIndex * audioContext.sampleRate) / (analyzer.fftSize * 2);

        // Simple sentiment analysis based on audio characteristics
        // In a real implementation, this would use ML models for vocal sentiment analysis
        let sentiment: Sentiment = 'neutral';
        let confidence = Math.floor(Math.random() * 30) + 50; // 50-79%

        if (volume > 0.3 && frequency > 200) {
          sentiment = 'positive';
          confidence = Math.floor(Math.random() * 30) + 70; // 70-99%
        } else if (volume < 0.1) {
          sentiment = 'neutral';
        } else if (frequency < 150) {
          sentiment = 'negative';
          confidence = Math.floor(Math.random() * 25) + 60; // 60-84%
        }

        setAnalysis({
          volume,
          sentiment,
          confidence,
          frequency,
        });

        animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      };

      analyzeAudio();
    } catch (error) {
      console.error('Audio analysis setup error:', error);
    }
  }, [stream, enabled]);

  const stopAnalysis = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }

    setIsAnalyzing(false);
    setAnalysis(null);
  }, []);

  useEffect(() => {
    if (stream && enabled) {
      startAnalysis();
    } else {
      stopAnalysis();
    }

    return () => {
      stopAnalysis();
    };
  }, [stream, enabled, startAnalysis, stopAnalysis]);

  return {
    analysis,
    isAnalyzing,
    startAnalysis,
    stopAnalysis,
  };
}
