import jsQR from 'jsqr';
import { Camera, CheckCircle2, QrCode, Upload, XCircle } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { Modal } from '../ui/Modal';

export function QrScannerModal({
  eventId,
  eventTitle,
  open,
  onClose,
  onCheckedIn,
}: {
  eventId: string;
  eventTitle: string;
  open: boolean;
  onClose: () => void;
  onCheckedIn: () => void;
}) {
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
    studentName?: string;
    certificateCode?: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<string>('');
  const submittingRef = useRef<boolean>(false);
  const openRef = useRef<boolean>(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setResult(null);
      setManualInput('');
      lastScannedRef.current = '';
    }
    return () => stopCamera();
  }, [open]);

  const verifyTicketPayload = async (qrToken: string) => {
    if (!qrToken.trim() || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setResult(null);

    try {
      const data = await apiRequest<{
        student: { fullName: string };
        ticketCode: string;
        certificate?: { certificateCode: string };
      }>('/api/attendance/scan', {
        method: 'POST',
        body: JSON.stringify({ eventId, qrToken: qrToken.trim() }),
      });

      setResult({
        ok: true,
        message: `Checked in ${data.student.fullName} (Ticket ${data.ticketCode}).`,
        studentName: data.student.fullName,
        certificateCode: data.certificate?.certificateCode,
      });
      setManualInput('');
      onCheckedIn();
    } catch (err) {
      lastScannedRef.current = '';
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Ticket verification failed.',
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;

    let cancelled = false;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video.play().catch(() => {
      if (!cancelled) {
        stopCamera();
        setResult({
          ok: false,
          message: 'Unable to start camera preview. Upload a ticket QR image or enter the ticket code below.',
        });
      }
    });

    const scanFrame = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data && code.data !== lastScannedRef.current) {
            lastScannedRef.current = code.data;
            verifyTicketPayload(code.data);
          }
        }
      }
      rafRef.current = requestAnimationFrame(scanFrame);
    };
    rafRef.current = requestAnimationFrame(scanFrame);

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive]);

  const startCamera = async () => {
    setResult(null);
    lastScannedRef.current = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (!openRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setResult({
        ok: false,
        message:
          'Camera access was unavailable or denied. You can upload a ticket QR image or enter the ticket code below.',
      });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setResult(null);

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height);
      if (decoded?.data) {
        verifyTicketPayload(decoded.data);
      } else {
        setResult({
          ok: false,
          message: 'No valid QR code was detected in the uploaded image.',
        });
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setResult({
        ok: false,
        message: 'Could not read the selected image file.',
      });
    };
    img.src = objectUrl;
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="QR Ticket Check-In"
      subtitle={eventTitle}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-3">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="raster-btn-primary px-4 py-2 text-sm"
            >
              <Camera className="w-4 h-4" />
              <span>Start Camera Scanner</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="raster-btn-secondary px-4 py-2 text-sm"
            >
              <span>Stop Camera</span>
            </button>
          )}

          <label className="raster-btn-secondary px-4 py-2 text-sm cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Scan QR Image</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
        </div>

        {cameraActive ? (
          <div className="relative overflow-hidden border border-[var(--surface-rule)] bg-slate-950 aspect-video">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            <canvas ref={canvasRef} className="hidden" />
          </div>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyTicketPayload(manualInput);
          }}
          className="space-y-2.5 pt-2 border-t border-[var(--surface-rule-soft)]"
        >
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Ticket Code or Scanned QR Payload
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="e.g. CC-A1B2-C3D4 or CC1:..."
              className="raster-input flex-1 px-3.5 py-2 text-sm font-mono"
            />
            <button
              type="submit"
              disabled={submitting || !manualInput.trim()}
              className="raster-btn-primary px-4 py-2 text-sm disabled:opacity-50"
            >
              <QrCode className="w-4 h-4" />
              <span>{submitting ? 'Verifying...' : 'Verify'}</span>
            </button>
          </div>
        </form>

        {result ? (
          <div
            className={`border p-4 flex items-start gap-3 ${
              result.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/60 text-emerald-900 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-700/60 text-red-900 dark:text-red-200'
            }`}
          >
            {result.ok ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            )}
            <div className="text-sm">
              <p className="font-medium">{result.message}</p>
              {result.certificateCode ? (
                <p className="text-xs mt-1 text-emerald-800 dark:text-emerald-300 font-mono">
                  Issued Certificate: {result.certificateCode}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
