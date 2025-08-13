import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Camera } from 'lucide-react';

interface PermissionsModalProps {
  open: boolean;
  onClose: () => void;
  onRequestPermissions: () => void;
}

export function PermissionsModal({ open, onClose, onRequestPermissions }: PermissionsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-800 border-slate-700 w-full max-w-sm">
        <DialogHeader className="text-center">
          <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Camera className="text-primary w-8 h-8" />
          </div>
          <DialogTitle className="text-xl font-semibold">Camera & Microphone Access</DialogTitle>
          <DialogDescription className="text-slate-400 text-sm">
            MovieMind needs access to your camera and microphone to analyze your reactions in real-time. 
            Your video is processed locally and never stored.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 mt-4">
          <Button 
            className="w-full bg-primary hover:bg-indigo-600" 
            onClick={onRequestPermissions}
            data-testid="button-allow-permissions"
          >
            Allow Access
          </Button>
          <Button 
            variant="outline" 
            className="w-full bg-slate-700 hover:bg-slate-600 border-slate-600" 
            onClick={onClose}
            data-testid="button-maybe-later"
          >
            Maybe Later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
