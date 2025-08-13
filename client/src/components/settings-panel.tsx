import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SettingsPanelProps {
  audioAnalysisEnabled: boolean;
  facialDetectionEnabled: boolean;
  predictionSensitivity: 'low' | 'medium' | 'high';
  onToggleAudioAnalysis: (enabled: boolean) => void;
  onToggleFacialDetection: (enabled: boolean) => void;
  onChangePredictionSensitivity: (sensitivity: 'low' | 'medium' | 'high') => void;
}

export function SettingsPanel({
  audioAnalysisEnabled,
  facialDetectionEnabled,
  predictionSensitivity,
  onToggleAudioAnalysis,
  onToggleFacialDetection,
  onChangePredictionSensitivity,
}: SettingsPanelProps) {
  return (
    <Card className="bg-slate-800/30 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Audio Analysis</div>
            <div className="text-sm text-slate-400">Analyze vocal tones and patterns</div>
          </div>
          <Switch
            checked={audioAnalysisEnabled}
            onCheckedChange={onToggleAudioAnalysis}
            data-testid="switch-audio-analysis"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Facial Detection</div>
            <div className="text-sm text-slate-400">Track facial expressions</div>
          </div>
          <Switch
            checked={facialDetectionEnabled}
            onCheckedChange={onToggleFacialDetection}
            data-testid="switch-facial-detection"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Prediction Sensitivity</div>
            <div className="text-sm text-slate-400">How quickly predictions update</div>
          </div>
          <Select value={predictionSensitivity} onValueChange={onChangePredictionSensitivity}>
            <SelectTrigger className="w-24 bg-slate-700 border-slate-600" data-testid="select-prediction-sensitivity">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
