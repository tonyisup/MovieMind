import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Prediction } from '@shared/schema';
import { cn } from '@/lib/utils';

interface RealTimePredictionsProps {
  currentPrediction: Prediction | null;
  recentPredictions: Prediction[];
  isProcessing: boolean;
}

export function RealTimePredictions({
  currentPrediction,
  recentPredictions,
  isProcessing,
}: RealTimePredictionsProps) {
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-success';
    if (confidence >= 60) return 'text-warning';
    return 'text-danger';
  };

  const getEmotionColor = (emotion: string) => {
    switch (emotion.toLowerCase()) {
      case 'happy':
        return 'bg-success';
      case 'sad':
        return 'bg-danger';
      case 'surprised':
        return 'bg-secondary';
      case 'neutral':
        return 'bg-warning';
      default:
        return 'bg-muted';
    }
  };

  const formatTimeAgo = (timestamp: Date) => {
    const diff = Date.now() - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'now';
    return `${minutes}m ago`;
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Real-Time Predictions</h2>
        <div className="flex items-center space-x-2 text-xs text-slate-400">
          <div className={cn(
            "w-2 h-2 rounded-full",
            isProcessing ? "bg-success animate-pulse" : "bg-muted"
          )} data-testid="processing-indicator"></div>
          <span data-testid="processing-status">
            {isProcessing ? 'Processing...' : 'Idle'}
          </span>
        </div>
      </div>

      {/* Current prediction */}
      {currentPrediction && (
        <Card className="prediction-card active bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className={cn("w-3 h-3 rounded-full", getEmotionColor(currentPrediction.emotion))}></div>
                <span className={cn("font-medium", getConfidenceColor(currentPrediction.confidence))} data-testid="current-prediction">
                  {currentPrediction.predictionText}
                </span>
              </div>
              <div className="text-right">
                <div className={cn("text-2xl font-bold", getConfidenceColor(currentPrediction.confidence))} data-testid="confidence-score">
                  {currentPrediction.confidence}%
                </div>
                <div className="text-xs text-slate-400">Confidence</div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Facial Expression</span>
                <span className="text-white font-medium" data-testid="facial-expression">
                  {currentPrediction.facialExpression || currentPrediction.emotion}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Audio Sentiment</span>
                <span className="text-white font-medium" data-testid="audio-sentiment">
                  {currentPrediction.audioSentiment || currentPrediction.sentiment}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Engagement Level</span>
                <span className="text-white font-medium" data-testid="engagement-level">
                  {currentPrediction.engagementLevel || 'Medium'}
                </span>
              </div>
            </div>

            <div className="mt-3 bg-slate-900/50 rounded-lg p-3">
              <div className="text-xs text-slate-400 mb-1">Prediction Details</div>
              <p className="text-sm text-slate-200" data-testid="prediction-detail">
                Based on your {currentPrediction.emotion} expression and {currentPrediction.sentiment} vocal tones, 
                confidence level: {currentPrediction.confidence}%
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Prediction history */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-slate-300">Recent Predictions</h3>
        
        {recentPredictions.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <p data-testid="no-predictions">No predictions yet. Start recording to see real-time analysis.</p>
          </div>
        ) : (
          recentPredictions.map((prediction) => (
            <Card 
              key={prediction.id} 
              className="prediction-card bg-slate-800/50 border-slate-700/30"
              data-testid={`prediction-${prediction.id}`}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={cn("w-2 h-2 rounded-full", getEmotionColor(prediction.emotion))}></div>
                    <span className="text-sm text-slate-200" data-testid={`prediction-text-${prediction.id}`}>
                      {prediction.predictionText}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant="outline" 
                      className={cn("font-medium", getConfidenceColor(prediction.confidence))}
                      data-testid={`prediction-confidence-${prediction.id}`}
                    >
                      {prediction.confidence}%
                    </Badge>
                    <span className="text-xs text-slate-400" data-testid={`prediction-time-${prediction.id}`}>
                      {formatTimeAgo(prediction.timestamp)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </section>
  );
}
