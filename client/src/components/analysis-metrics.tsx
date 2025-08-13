import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalysisSession, Prediction } from '@shared/schema';

interface AnalysisMetricsProps {
  session: AnalysisSession | null;
  predictions: Prediction[];
  sessionDuration: number; // in seconds
}

export function AnalysisMetrics({ session, predictions, sessionDuration }: AnalysisMetricsProps) {
  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  };

  const calculateAverageConfidence = () => {
    if (predictions.length === 0) return 0;
    const sum = predictions.reduce((acc, pred) => acc + pred.confidence, 0);
    return Math.round(sum / predictions.length);
  };

  const calculateEngagementScore = () => {
    if (predictions.length === 0) return 0;
    // Simple engagement score based on prediction confidence and frequency
    const avgConfidence = calculateAverageConfidence();
    const frequency = predictions.length / Math.max(sessionDuration / 60, 1); // predictions per minute
    return Math.min(10, Math.round(avgConfidence / 10 + frequency));
  };

  const getEmotionTimeline = () => {
    if (predictions.length === 0) return [];
    
    // Group predictions by emotion and calculate duration
    const emotionCounts = predictions.reduce((acc, pred) => {
      acc[pred.emotion] = (acc[pred.emotion] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(emotionCounts).map(([emotion, count]) => ({
      emotion,
      percentage: (count / predictions.length) * 100,
    }));
  };

  const emotionTimeline = getEmotionTimeline();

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

  return (
    <Card className="bg-slate-800/30 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Analysis Metrics</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary" data-testid="total-predictions">
              {predictions.length}
            </div>
            <div className="text-xs text-slate-400">Total Predictions</div>
            <div className="text-xs text-slate-500 mt-1">Debug: {JSON.stringify(predictions.slice(0, 2))}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-success" data-testid="average-confidence">
              {calculateAverageConfidence()}%
            </div>
            <div className="text-xs text-slate-400">Avg Confidence</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-secondary" data-testid="session-duration">
              {formatDuration(sessionDuration)}
            </div>
            <div className="text-xs text-slate-400">Session Time</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-warning" data-testid="engagement-score">
              {calculateEngagementScore()}
            </div>
            <div className="text-xs text-slate-400">Engagement</div>
          </div>
        </div>

        {/* Emotion timeline */}
        <div>
          <div className="text-sm font-medium text-slate-300 mb-2">Emotion Timeline</div>
          <div className="flex items-center h-8 bg-slate-900/50 rounded-lg overflow-hidden" data-testid="emotion-timeline">
            {emotionTimeline.length === 0 ? (
              <div className="w-full h-full bg-muted flex items-center justify-center">
                <span className="text-xs text-slate-400">No data</span>
              </div>
            ) : (
              emotionTimeline.map((emotion, index) => (
                <div
                  key={emotion.emotion}
                  className={`h-full ${getEmotionColor(emotion.emotion)}`}
                  style={{ width: `${emotion.percentage}%` }}
                  title={`${emotion.emotion}: ${emotion.percentage.toFixed(1)}%`}
                  data-testid={`emotion-bar-${emotion.emotion}`}
                />
              ))
            )}
          </div>
          <div className="flex justify-between text-xs text-slate-400 mt-1">
            <span>Start</span>
            <span>Now</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
