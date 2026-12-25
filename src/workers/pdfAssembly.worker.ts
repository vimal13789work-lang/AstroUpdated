import { buildMultiPageA4PdfBytes, type PdfBuildOptions, type PdfJpegPageInput } from '../lib/kundaliReportExporter';

export interface PdfWorkerRequest {
  seqId: number;
  pages: PdfJpegPageInput[];
  options?: PdfBuildOptions;
}

export type PdfWorkerMessage =
  | { type: 'progress'; seqId: number; pct: number; label: string }
  | { type: 'done'; seqId: number; buffer: ArrayBuffer }
  | { type: 'error'; seqId: number; message: string };

self.addEventListener('message', (event: MessageEvent<PdfWorkerRequest>) => {
  const { seqId, pages, options } = event.data;
  try {
    const bytes = buildMultiPageA4PdfBytes(pages, options, (pct, label) => {
      const msg: PdfWorkerMessage = { type: 'progress', seqId, pct, label };
      self.postMessage(msg);
    });
    const transferBuffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(transferBuffer).set(bytes);
    const doneMsg: PdfWorkerMessage = { type: 'done', seqId, buffer: transferBuffer };
    (self as unknown as { postMessage: (msg: unknown, transfer?: Transferable[]) => void }).postMessage(
      doneMsg,
      [transferBuffer]
    );
  } catch (err) {
    const errMsg: PdfWorkerMessage = {
      type: 'error',
      seqId,
      message: err instanceof Error ? err.message : 'PDF worker failure',
    };
    self.postMessage(errMsg);
  }
});
