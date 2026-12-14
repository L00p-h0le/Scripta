import { noteText, noteTitle, type Note } from '../notes/document';
import { createPaperLayout, drawPaper, drawWrittenRange } from './paper';
import { fitPenPose, hoverOffset } from './pen3d';
import { pen3d, renderPen, renderPenShadow } from './penModels3d';
import { penPose, WritingPlayback } from './playback';
import { getNotebookTheme, titleFont } from './themes';

export const noteDate = (note: Note) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(note.createdAt);

function download(blob: Blob, note: Note, extension: string) {
  const name = noteTitle(note).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/[. ]+$/, '').slice(0, 90);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name || 'Scripta note'}.${extension}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Waits for the theme's title face so an export never falls back to a system font. */
export async function themeFontReady(note: Note) {
  try { await document.fonts.load(titleFont(getNotebookTheme(note.stationery.notebookTheme))); } catch { /* Fall back. */ }
}

export function downloadText(note: Note) {
  download(new Blob([noteText(note.runs)], { type: 'text/plain;charset=utf-8' }), note, 'txt');
}

export async function downloadPng(note: Note, width: number) {
  await themeFontReady(note);
  const layout = createPaperLayout(note.runs, note.stationery, width);
  const { height } = layout;
  const scale = Math.min(2, 8192 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create an image for this note.');
  ctx.scale(canvas.width / width, canvas.height / height);
  drawPaper(ctx, layout, note.stationery, noteTitle(note), noteDate(note));
  drawWrittenRange(ctx, layout, 0, layout.glyphs.length);
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!png) throw new Error('Unable to create an image for this note.');
  download(png, note, 'png');
}

const CLIP_MS = 30_000;
const VIDEO_TYPES = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

export function replayFormat() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return undefined;
  return VIDEO_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

export async function downloadReplay(note: Note, width: number, signal: AbortSignal,
  onProgress: (progress: number) => void) {
  const format = replayFormat();
  if (!format) throw new Error('This browser cannot record a replay clip.');
  await themeFontReady(note);
  signal.throwIfAborted();
  const { penModel, inkId } = note.stationery;
  const layout = createPaperLayout(note.runs, note.stationery, width);
  const playback = new WritingPlayback(layout);
  const height = Math.min(layout.height, Math.max(320, Math.round(width * 0.8)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width / 2) * 2;
  canvas.height = Math.ceil(height / 2) * 2;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Unable to prepare a replay clip.');
  const stream = canvas.captureStream(30);
  const eventCleanup = new AbortController();
  const title = noteTitle(note);
  const date = noteDate(note);

  let frame = 0;
  let recorder: MediaRecorder | undefined;
  try {
    const recording = recorder = new MediaRecorder(stream, { mimeType: format });
    const chunks: Blob[] = [];
    const started = performance.now();
    let last = started;
    let finished = 0;
    let reported = -1;
    const draw = (now: number) => {
      const dt = Math.min(48, now - last);
      if (dt < 28) { frame = requestAnimationFrame(draw); return; }
      last = now;
      playback.advance(dt, now, note.stationery, false, false);
      const view = penPose(playback, note.stationery);
      const top = Math.max(0, Math.min(layout.height - height, view.y - height * 0.56));
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, -top * canvas.height / height);
      drawPaper(ctx, layout, note.stationery, title, date, top, top + height);
      drawWrittenRange(ctx, layout, 0, playback.index, top, top + height);
      playback.paintActive(ctx, now);
      const pose = fitPenPose(pen3d(penModel), view.pose, width - view.x - 4);
      ctx.save();
      ctx.translate(view.x, view.y);
      renderPenShadow(ctx, penModel, pose, canvas.width / width);
      ctx.translate(...hoverOffset(pose));
      renderPen(ctx, penModel, inkId, pose);
      ctx.restore();

      const elapsed = now - started;
      const progress = Math.min(99, Math.floor(Math.max(elapsed / CLIP_MS, playback.index / layout.glyphs.length) * 100));
      if (progress !== reported) { reported = progress; onProgress(progress); }
      if (!playback.isWriting && !finished) finished = now;
      if (elapsed >= CLIP_MS || finished && now - finished >= 400) recording.stop();
      else frame = requestAnimationFrame(draw);
    };

    const blob = await new Promise<Blob>((resolve, reject) => {
      const cancel = () => reject(signal.reason);
      const hidden = () => { if (document.hidden) reject(new Error('Keep Scripta open while recording.')); };
      recording.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recording.onerror = () => reject(new Error('The browser could not record the clip.'));
      recording.onstop = () => {
        if (chunks.length) resolve(new Blob(chunks, { type: recording.mimeType }));
        else reject(new Error('The browser returned an empty clip.'));
      };
      signal.addEventListener('abort', cancel, { once: true });
      document.addEventListener('visibilitychange', hidden, { signal: eventCleanup.signal });
      eventCleanup.signal.addEventListener('abort', () => signal.removeEventListener('abort', cancel));
      try { recording.start(); frame = requestAnimationFrame(draw); } catch (error) { reject(error); }
    });
    signal.throwIfAborted();
    download(blob, note, blob.type.includes('mp4') ? 'mp4' : 'webm');
  } finally {
    eventCleanup.abort();
    cancelAnimationFrame(frame);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    for (const track of stream.getTracks()) track.stop();
  }
}
