import { useState, useEffect, useCallback, useRef } from 'react';
import type { Emotion } from '@shared/schema';

interface FacialAnalysis {
  emotion: Emotion;
  confidence: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export function useFacialDetection(videoElement: HTMLVideoElement | null, enabled: boolean = true) {
  const [analysis, setAnalysis] = useState<FacialAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const intervalRef = useRef<number>();
  const canvasRef = useRef<HTMLCanvasElement>();

  const analyzeFrame = useCallback(() => {
    if (!videoElement || !enabled) return;

    try {
      // Create canvas for frame analysis
      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      ctx.drawImage(videoElement, 0, 0);

      // Enhanced emotion detection simulation with more nuanced expressions
      // In a real implementation, this would use advanced computer vision
      // This simulates detecting micro-expressions and complex emotions
      const allEmotions: Emotion[] = [
        'happy', 'sad', 'surprised', 'neutral', 'angry', 'fearful', 'disgusted',
        'confused', 'disbelief', 'contempt', 'bored', 'amused', 'excited', 
        'worried', 'skeptical', 'impressed', 'shocked', 'frustrated'
      ];
      
      // Simulate more realistic emotion distribution based on typical movie reactions
      const weightedEmotions = [
        { emotion: 'confused' as Emotion, weight: 15 },
        { emotion: 'surprised' as Emotion, weight: 12 },
        { emotion: 'happy' as Emotion, weight: 10 },
        { emotion: 'disbelief' as Emotion, weight: 10 },
        { emotion: 'impressed' as Emotion, weight: 8 },
        { emotion: 'worried' as Emotion, weight: 8 },
        { emotion: 'angry' as Emotion, weight: 7 },
        { emotion: 'frustrated' as Emotion, weight: 7 },
        { emotion: 'shocked' as Emotion, weight: 6 },
        { emotion: 'skeptical' as Emotion, weight: 5 },
        { emotion: 'excited' as Emotion, weight: 5 },
        { emotion: 'neutral' as Emotion, weight: 4 },
        { emotion: 'sad' as Emotion, weight: 3 }
      ];
      
      // Pick emotion based on weights
      const totalWeight = weightedEmotions.reduce((sum, item) => sum + item.weight, 0);
      let random = Math.random() * totalWeight;
      let selectedEmotion: Emotion = 'neutral';
      
      for (const item of weightedEmotions) {
        random -= item.weight;
        if (random <= 0) {
          selectedEmotion = item.emotion;
          break;
        }
      }
      
      const confidence = Math.floor(Math.random() * 35) + 65; // 65-99% for better accuracy

      // Simulate face bounding box
      const boundingBox = {
        x: canvas.width * 0.3,
        y: canvas.height * 0.25,
        width: canvas.width * 0.4,
        height: canvas.height * 0.35,
      };

      setAnalysis({
        emotion: selectedEmotion,
        confidence,
        boundingBox,
      });
    } catch (error) {
      console.error('Facial analysis error:', error);
    }
  }, [videoElement, enabled]);

  const startAnalysis = useCallback(() => {
    if (intervalRef.current) return;

    setIsAnalyzing(true);
    // Analyze every 5 seconds to reduce computation and data usage
    intervalRef.current = window.setInterval(analyzeFrame, 5000);
  }, [analyzeFrame]);

  const stopAnalysis = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = undefined;
    }
    setIsAnalyzing(false);
    setAnalysis(null);
  }, []);

  useEffect(() => {
    if (videoElement && enabled) {
      startAnalysis();
    } else {
      stopAnalysis();
    }

    return () => {
      stopAnalysis();
    };
  }, [videoElement, enabled, startAnalysis, stopAnalysis]);

  return {
    analysis,
    isAnalyzing,
    startAnalysis,
    stopAnalysis,
  };
}
