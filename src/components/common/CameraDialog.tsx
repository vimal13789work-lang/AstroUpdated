import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FrameCollector } from '../../lib/videoVerificationEngine';

const SECONDS = 10;

/** लैपटॉप पर वेबकैम से फ़ोटो या वीडियो। मोबाइल पर इसकी जगह फ़ोन का अपना कैमरा खुलता है। */
export const CameraDialog: React.FC<{ isEn: boolean; mode: 'photo' | 'video'; tip: string; onFiles: (files: File[]) => void; onClose: () => void }> = ({ isEn, mode, tip, onFiles, onClose }) => {
  const video = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<'opening' | 'ready' | 'failed'>('opening');
  const [processing, setProcessing] = useState(false);

  /** वीडियो में बचे सेकंड; null = अभी शुरू नहीं */
  const [left, setLeft] = useState<number | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const done = useRef<() => void>(() => undefined);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let closed = false;
    const open = navigator.mediaDevices?.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } } }) ?? Promise.reject(new Error('no camera'));
    open
      .then((s) => {
        if (closed) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setState('failed'));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      closed = true;
      stop.current?.();
      stream?.getTracks().forEach((t) => t.stop());
      window.removeEventListener('keydown', onKey, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shoot = () => {
    const v = video.current;
    if (!v || processing) return;
    setProcessing(true);
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (b) onFiles([new File([b], 'camera.jpg', { type: 'image/jpeg' })]);
        onClose();
      },
      'image/jpeg',
      0.92
    );
  };

  const record = () => {
    const v = video.current;
    if (!v || processing) return;
    // रिकॉर्ड करते-करते ही साफ़ फ़्रेम चुनते जाते हैं
    const frames = new FrameCollector(SECONDS / 6 + 0.001);
    const start = performance.now();
    setLeft(SECONDS);
    const timer = window.setInterval(() => {
      const t = (performance.now() - start) / 1000;
      if (t >= SECONDS) return void finish();
      frames.offer(v, t);
      setLeft(Math.ceil(SECONDS - t));
    }, 200);
    stop.current = () => window.clearInterval(timer);
    const finish = async () => {
      window.clearInterval(timer);
      stop.current = null;
      setProcessing(true);
      const files = await frames.files();
      if (files.length > 0) onFiles(files);
      onClose();
    };
    done.current = () => void finish();
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={mode === 'video' ? (isEn ? 'Record a video' : 'कैमरे से वीडियो') : isEn ? 'Take a photo' : 'कैमरे से फ़ोटो'} className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
        <p className="text-sm text-light-on-surface dark:text-dark-on-surface">
          {state === 'failed'
            ? isEn
              ? 'The camera did not open. Allow the camera for this site, or choose a photo from the gallery.'
              : 'कैमरा नहीं खुला। ब्राउज़र में इस साइट को कैमरे की अनुमति दें, या गैलरी से फ़ोटो चुनें।'
            : tip}
        </p>
        {state !== 'failed' && (
          <video ref={video} autoPlay playsInline muted onLoadedData={() => setState('ready')} className="w-full max-h-[60dvh] rounded-lg bg-black object-contain -scale-x-100" />
        )}
        {processing && (
          <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-lg border-l-4 border-amber-600 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/50 px-3 py-2 text-xs font-medium text-amber-950 dark:text-amber-100">
            <Loader2 className="w-4 h-4 shrink-0 animate-spin text-amber-700 dark:text-amber-300" aria-hidden="true" />
            <span>
              {mode === 'video'
                ? isEn
                  ? 'Processing recorded video… Extracting the clearest frames for reading.'
                  : 'रिकॉर्ड किया गया वीडियो प्रोसेस हो रहा है… जाँच के लिए सबसे साफ़ फ़्रेम निकाले जा रहे हैं।'
                : isEn
                  ? 'Processing captured photo…'
                  : 'खींची गई फ़ोटो प्रोसेस हो रही है…'}
            </span>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" disabled={processing} onClick={onClose} className="min-h-[44px] px-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface disabled:opacity-50">
            {isEn ? 'Close' : 'बंद करें'}
          </button>
          {state !== 'failed' && (
            <button
              type="button"
              disabled={state !== 'ready' || processing}
              onClick={mode === 'photo' ? shoot : left === null ? record : () => done.current()}
              className="min-h-[44px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold disabled:opacity-50"
            >
              {processing
                ? isEn ? 'Processing…' : 'प्रोसेस हो रहा है…'
                : mode === 'photo'
                  ? isEn ? 'Take photo' : 'फ़ोटो खींचें'
                  : left === null
                    ? isEn ? 'Start video' : 'वीडियो शुरू करें'
                    : isEn ? `Done (${left} s left)` : `हो गया (${left} सेकंड बाकी)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
