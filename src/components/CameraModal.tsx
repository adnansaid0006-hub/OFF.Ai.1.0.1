import React, {useEffect, useRef, useState} from 'react';
import {Camera, X} from 'lucide-react';
import type {AttachmentImage} from '../utils/types';

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (img: AttachmentImage) => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({open, onClose, onCapture}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError('');
    navigator.mediaDevices
      ?.getUserMedia({video: {facingMode: 'environment'}, audio: false})
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setError('Camera permission denied or no camera available on this device.');
      });

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    onCapture({
      id: `cam_${Date.now()}`,
      name: `camera_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.jpg`,
      mimeType: 'image/jpeg',
      dataUrl,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true">
      <div
        className="w-full max-w-md rounded-2xl border overflow-hidden"
        style={{backgroundColor: 'var(--th-bg-elevated)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b" style={{borderColor: 'var(--th-border)'}}>
          <span className="text-sm font-semibold">Camera Capture</span>
          <button onClick={onClose} className="p-1 rounded-full cursor-pointer" style={{color: 'var(--th-muted)'}}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative bg-black aspect-[4/3] flex items-center justify-center">
          {error ? (
            <p className="text-xs text-rose-300 px-6 text-center">{error}</p>
          ) : (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          )}
        </div>

        <div className="p-4 flex justify-center">
          <button
            onClick={handleSnap}
            disabled={Boolean(error)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold disabled:opacity-40 cursor-pointer"
            style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
          >
            <Camera className="w-4 h-4" />
            Capture Photo
          </button>
        </div>
      </div>
    </div>
  );
};
