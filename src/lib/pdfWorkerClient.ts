import {
  buildMultiPageA4Pdf,
  type PdfBuildOptions,
  type PdfJpegPageInput,
} from './kundaliReportExporter';
import type { PdfWorkerMessage } from '../workers/pdfAssembly.worker';

let sharedWorker: Worker | null = null;
let workerUnavailable = false;
let nextSeqId = 1;

function getPdfWorker(): Worker | null {
  if (workerUnavailable || typeof Worker === 'undefined') return null;
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(new URL('../workers/pdfAssembly.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      workerUnavailable = true;
      sharedWorker = null;
      return null;
    }
  }
  return sharedWorker;
}

export async function assembleMultiPagePdfAsync(
  pages: PdfJpegPageInput[],
  options: PdfBuildOptions = {},
  onProgress?: (pct: number, label: string) => void
): Promise<Blob> {
  if (pages.length === 0) {
    throw new Error('PDF निर्माण हेतु कम से कम एक पृष्ठ आवश्यक है।');
  }

  const worker = getPdfWorker();
  if (!worker) {
    onProgress?.(95, 'Finalizing PDF…');
    const blob = buildMultiPageA4Pdf(pages, options);
    onProgress?.(100, 'PDF ready');
    return blob;
  }

  const seqId = nextSeqId++;

  return new Promise<Blob>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    };

    const handleMessage = (event: MessageEvent<PdfWorkerMessage>) => {
      const data = event.data;
      if (!data || data.seqId !== seqId) return;
      if (data.type === 'progress') {
        onProgress?.(data.pct, data.label);
      } else if (data.type === 'done') {
        cleanup();
        resolve(new Blob([data.buffer], { type: 'application/pdf' }));
      } else if (data.type === 'error') {
        cleanup();
        reject(new Error(data.message));
      }
    };

    const handleError = () => {
      cleanup();
      workerUnavailable = true;
      sharedWorker = null;
      try {
        resolve(buildMultiPageA4Pdf(pages, options));
      } catch (fallbackErr) {
        reject(fallbackErr);
      }
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    try {
      const transferableBuffers: Transferable[] = [];
      const clonedPages: PdfJpegPageInput[] = pages.map((p) => {
        const copy = new Uint8Array(p.jpegBytes.byteLength);
        copy.set(p.jpegBytes);
        transferableBuffers.push(copy.buffer);
        return {
          jpegBytes: copy,
          width: p.width,
          height: p.height,
        };
      });
      worker.postMessage({ seqId, pages: clonedPages, options }, transferableBuffers);
    } catch {
      cleanup();
      resolve(buildMultiPageA4Pdf(pages, options));
    }
  });
}
