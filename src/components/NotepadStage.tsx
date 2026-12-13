import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref, type RefObject } from 'react';
import { noteText, noteTitle, type Note, type Selection, type Stationery } from '../notes/document';
import { noteDate } from '../engine/downloads';
import { getPenModel } from '../engine/inkRenderer';
import { createPaperLayout, drawPaper, drawWrittenRange, graphemeCount, paperCaret, paperOffsetAt, paperSelection, type PaperLayout } from '../engine/paper';
import { penPose, WritingPlayback } from '../engine/playback';
import { PenSoundEngine } from '../engine/soundEngine';
import { SleekPen } from './SleekPen';
import { NoteEditor, type NoteEditorHandle } from './NoteEditor';

export interface NotepadStageHandle {
  playDemo: () => void;
  replay: () => void;
  paperWidth: () => number;
  penArtwork: () => SVGSVGElement | null;
}

interface Props {
  note: Note;
  visible: boolean;
  soundEnabled: boolean;
  topbarRef: RefObject<HTMLElement | null>;
  editorRef: Ref<NoteEditorHandle>;
  onEdit: (value: string, selection: Selection, previous?: Selection) => void;
  onHistory: (direction: 'undo' | 'redo') => void;
}
type Mode = 'note' | 'replay' | 'demo';
type PlaybackStatus = 'idle' | 'writing' | 'paused';
interface Slice { top: number; height: number; width: number; dpr: number }
const PEN_LENGTH = 296;
const PEN_HALF_HEIGHT = 30;

function sameGeometry(left: Stationery, right: Stationery) {
  return left.fontId === right.fontId && left.writingStyle === right.writingStyle &&
    left.penModel === right.penModel && left.nibWeight === right.nibWeight;
}

export const NotepadStage = forwardRef<NotepadStageHandle, Props>(function NotepadStage(
  { note, visible, soundEnabled, topbarRef, editorRef, onEdit, onHistory }, ref,
) {
  const paper = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const active = useRef<HTMLCanvasElement>(null);
  const pen = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const contact = useRef<HTMLDivElement>(null);
  const selectionLayer = useRef<HTMLDivElement>(null);
  const selection = useRef<Selection | null>(null);
  const paintedSelection = useRef<{ layout: PaperLayout; selection: Selection | null; top: number; bottom: number }>(null);
  const sound = useRef<PenSoundEngine | null>(null);
  const [width, setWidth] = useState(760);
  const [height, setHeight] = useState(678);
  const [mode, setMode] = useState<Mode>('note');
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const currentMode = useRef<Mode>('note');
  const paused = useRef(false);
  const reduced = useRef(false);
  const model = useRef<{ note: Note; layout: PaperLayout } | null>(null);
  const playback = useRef<WritingPlayback | null>(null);
  const slice = useRef<Slice | null>(null);
  const painted = useRef(0);
  const dirtyRows = useRef<number[]>([]);
  const frame = useRef(0);
  const lastFrame = useRef(0);
  const paperDirty = useRef(true);
  const date = useMemo(() => noteDate(note), [note.createdAt]);
  const props = useRef({ note, visible, date });
  props.current = { note, visible, date };

  function paintSelection(recording: WritingPlayback, top: number, bottom: number) {
    const layer = selectionLayer.current;
    if (!layer) return;
    const { layout } = recording;
    const range = selection.current;
    const isAppending = range?.start === layout.text.length && range.start === range.end && recording.isWriting;
    const visibleSelection = currentMode.current === 'note' && !isAppending ? range : null;
    const prior = paintedSelection.current;
    if (prior?.layout === layout && prior.selection === visibleSelection && prior.top === top && prior.bottom === bottom) return;
    paintedSelection.current = { layout, selection: visibleSelection, top, bottom };
    layer.replaceChildren();
    if (!visibleSelection) return;

    const { start, end } = visibleSelection;
    if (start === end) {
      const caret = paperCaret(layout, start);
      const marker = document.createElement('span');
      marker.className = 'paper-caret';
      marker.style.cssText = `left:${caret.x}px;top:${caret.y - layout.size * 0.67}px;height:${layout.size * 0.77}px`;
      layer.append(marker);
      return;
    }
    const marks = document.createDocumentFragment();
    for (const row of paperSelection(layout, start, end, top, bottom)) {
      const marker = document.createElement('span');
      marker.className = 'paper-selection';
      marker.style.cssText = `left:${row.x}px;top:${row.y}px;width:${row.width}px;height:${layout.size}px`;
      marks.append(marker);
    }
    layer.append(marks);
  }

  function paint(now: number) {
    const recording = playback.current;
    const element = paper.current;
    const baseCanvas = base.current;
    const wetCanvas = active.current;
    if (!recording || !element || !baseCanvas || !wetCanvas || !props.current.visible) return;
    const ctx = baseCanvas.getContext('2d');
    const wet = wetCanvas.getContext('2d');
    if (!ctx || !wet) return;

    const { layout, index } = recording;
    const rect = element.getBoundingClientRect();
    const contentLeft = rect.left + element.clientLeft;
    const contentTop = rect.top + element.clientTop;
    const viewportWidth = document.documentElement.clientWidth;
    const topbarBottom = Math.max(0, topbarRef.current?.getBoundingClientRect().bottom ?? 0);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const top = Math.min(Math.max(0, layout.height - 1), Math.max(0, Math.floor(-rect.top / 384) * 384 - 384));
    const height = Math.min(layout.height - top, window.innerHeight + 1152);
    const old = slice.current;
    const changed = !old || old.top !== top || old.height !== height || old.width !== layout.width || old.dpr !== dpr;
    if (changed) {
      slice.current = { top, height, width: layout.width, dpr };
      for (const canvas of [baseCanvas, wetCanvas]) {
        canvas.width = Math.ceil(layout.width * dpr);
        canvas.height = Math.ceil(height * dpr);
        canvas.style.width = `${layout.width}px`;
        canvas.style.height = `${height}px`;
        canvas.style.top = `${top}px`;
      }
      dirtyRows.current = [];
    }

    const bottom = top + height;
    const { note } = props.current;
    const demo = currentMode.current === 'demo';
    const settings = note.stationery;
    if (changed || paperDirty.current) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
      drawPaper(ctx, layout, settings, demo ? 'Pen demo' : noteTitle(note), props.current.date, top, bottom);
      painted.current = 0;
      paperDirty.current = false;
    }
    if (painted.current < index) {
      drawWrittenRange(ctx, layout, painted.current, index, top, bottom);
      painted.current = index;
    }

    const rows = recording.activeLines(now);
    wet.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
    for (const line of new Set([...dirtyRows.current, ...rows])) {
      const y = layout.header + line * layout.lineHeight;
      wet.clearRect(0, y, layout.width, layout.lineHeight + 22);
    }
    recording.paintActive(wet, now);
    dirtyRows.current = rows;
    element.dataset.renderedCount = String(index);
    paintSelection(recording, top, bottom);

    const pose = penPose(recording, settings);
    const { x, y } = recording.point;
    const spaceToRight = Math.max(1, viewportWidth - contentLeft - pose.x - 4);
    const spaceAbove = Math.max(1, contentTop + pose.y - topbarBottom - 4);
    const baseScale = Math.min(1, viewportWidth / 520, spaceToRight / PEN_HALF_HEIGHT);
    const barrelReach = Math.min(1, Math.max(0, (spaceToRight / baseScale - PEN_HALF_HEIGHT) / PEN_LENGTH));
    // Tilt and scale around the nib so the barrel can clear the viewport edge and toolbar.
    const angle = Math.min(pose.angle, -Math.acos(barrelReach) * 180 / Math.PI);
    const barrelRise = PEN_LENGTH * Math.sin(-angle * Math.PI / 180) + PEN_HALF_HEIGHT;
    const scale = Math.min(baseScale, spaceAbove / barrelRise);
    if (pen.current) {
      pen.current.style.transform = `translate3d(${pose.x}px, ${pose.y}px, 0) rotate(${angle}deg) scale(${scale})`;
    }
    if (shadow.current) {
      shadow.current.style.transform = `translate3d(${x + recording.lift * 6.2}px, ${y + recording.lift * 4.4}px, 0) rotate(${pose.restAngle * 0.48}deg) scale(${scale})`;
      shadow.current.style.opacity = String(Math.max(0.08, 0.24 - recording.lift * 0.1));
    }
    if (contact.current) {
      contact.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      contact.current.style.opacity = String(Math.max(0, 0.42 * (1 - recording.lift * 2.6)));
    }
  }

  function tick(now: number) {
    frame.current = 0;
    const recording = playback.current;
    if (!recording || !props.current.visible) return;
    const dt = lastFrame.current ? Math.min(48, Math.max(1, now - lastFrame.current)) : 16;
    lastFrame.current = now;
    const settings = props.current.note.stationery;
    const isMoving = recording.isWriting && !paused.current;
    if (isMoving) recording.advance(dt, now, settings, currentMode.current === 'note', reduced.current);
    if (isMoving && !recording.isWriting) setStatus('idle');
    sound.current?.update(isMoving ? recording.speed : 0, isMoving && recording.touching,
      getPenModel(settings.penModel).soundTimbre);
    paint(now);
    if (recording.isWriting && !paused.current || recording.needsFrame(now)) wake();
    else lastFrame.current = 0;
  }

  function wake() {
    if (!frame.current && props.current.visible) frame.current = requestAnimationFrame(tick);
  }

  function present(layout: PaperLayout, start: number, nextMode: Mode) {
    playback.current = new WritingPlayback(layout, start);
    currentMode.current = nextMode;
    paused.current = false;
    paperDirty.current = true;
    setMode(nextMode);
    setHeight(layout.height);
    setStatus(playback.current.isWriting ? 'writing' : 'idle');
    wake();
  }

  function returnToNote() {
    const layout = model.current?.layout;
    if (layout) present(layout, layout.glyphs.length, 'note');
  }

  useImperativeHandle(ref, () => ({
    paperWidth: () => width,
    penArtwork: () => pen.current?.querySelector<SVGSVGElement>('svg[data-pen-art]') ?? null,
    playDemo() {
      const { stationery } = props.current.note;
      const text = getPenModel(stationery.penModel).demoPassage;
      present(createPaperLayout([{ text, inkId: stationery.inkId }], stationery, width), 0, 'demo');
    },
    replay() {
      const layout = model.current?.layout;
      if (layout?.glyphs.length) present(layout, 0, 'replay');
    },
  }));

  useLayoutEffect(() => {
    const old = model.current;
    const geometryChanged = !old || old.layout.width !== width || !sameGeometry(old.note.stationery, note.stationery);
    const textChanged = !old || old.note.runs !== note.runs;
    const append = old && !geometryChanged && textChanged && currentMode.current === 'note' &&
      note.runs.length >= old.note.runs.length && old.note.runs.every((run, i) => {
        const next = note.runs[i];
        return next.inkId === run.inkId && (i < old.note.runs.length - 1 ? next.text === run.text : next.text.startsWith(run.text));
      }) && (!old.layout.text || /^[\x20-\x7e\n\t]+$/.test(note.runs.map(({ text }) => text).join('').slice(old.layout.text.length)));
    const layout = !old || geometryChanged || textChanged
      ? createPaperLayout(note.runs, note.stationery, width, append ? old.layout : undefined)
      : old.layout;
    model.current = { note, layout };

    if (!old || textChanged || geometryChanged) {
      if (!textChanged && currentMode.current === 'demo' && playback.current) {
        const sample = createPaperLayout([{ text: playback.current.layout.text, inkId: note.stationery.inkId }], note.stationery, width);
        present(sample, Math.min(playback.current.index, sample.glyphs.length), 'demo');
      } else if (!textChanged && currentMode.current === 'replay' && playback.current) {
        present(layout, Math.min(playback.current.index, layout.glyphs.length), 'replay');
      } else if (append && visible && !reduced.current) {
        const start = Math.max(playback.current?.index ?? 0, layout.glyphs.length - 160);
        if (playback.current?.index === start && !paused.current) {
          playback.current.layout = layout;
          setHeight(layout.height);
          setStatus(playback.current.isWriting ? 'writing' : 'idle');
          if (layout.height !== old.layout.height) paperDirty.current = true;
        } else present(layout, start, 'note');
      } else if (textChanged && visible && !reduced.current && currentMode.current === 'note' && old &&
        layout.text.startsWith(old.layout.text) && layout.glyphs.length > old.layout.glyphs.length) {
        present(layout, Math.max(old.layout.glyphs.length, layout.glyphs.length - 160), 'note');
      } else present(layout, layout.glyphs.length, 'note');
    }
    if (old?.note.title !== note.title || old?.note.stationery.paperStyle !== note.stationery.paperStyle) paperDirty.current = true;
    if (!visible && currentMode.current === 'note' && playback.current?.isWriting) returnToNote();
    if (visible) wake();
  }, [note, width, visible]);

  useEffect(() => {
    const engine = new PenSoundEngine();
    sound.current = engine;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      reduced.current = motion.matches;
      if (motion.matches && currentMode.current === 'note' && playback.current?.isWriting) returnToNote();
    };
    syncMotion();
    motion.addEventListener('change', syncMotion);
    const measure = () => {
      const next = paper.current?.clientWidth;
      if (next) setWidth(next);
      wake();
    };
    const observer = new ResizeObserver(measure);
    if (paper.current) observer.observe(paper.current);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      observer.disconnect();
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', measure);
      motion.removeEventListener('change', syncMotion);
      engine.dispose();
    };
  }, []);

  useEffect(() => { sound.current?.setEnabled(soundEnabled); }, [soundEnabled]);

  const { text, words, chars } = useMemo(() => {
    const text = noteText(note.runs);
    const trimmed = text.trim();
    return { text, words: trimmed ? trimmed.split(/\s+/u).length : 0, chars: graphemeCount(text.replace(/\n/g, '')) };
  }, [note.runs]);

  return (
    <section aria-label={visible ? 'Handwriting paper' : 'Text editor'} className="pb-5">
      {visible && <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-x-3 text-xs text-[#526075]">
        <span>{mode === 'demo' ? 'Pen demo' : `${words} ${words === 1 ? 'word' : 'words'} · ${chars} ${chars === 1 ? 'character' : 'characters'}`}</span>
        <div className="flex items-center gap-3">
          {status !== 'idle' && <button type="button" className="desk-text-button" onClick={() => {
            paused.current = !paused.current;
            setStatus(paused.current ? 'paused' : 'writing');
            wake();
          }}>{status === 'paused' ? 'Resume' : 'Pause'}</button>}
          {mode === 'demo' && <button type="button" className="desk-text-button" onClick={returnToNote}>Back to note</button>}
        </div>
      </div>}
      <div className="paper-surface relative">
        <div ref={paper} data-testid="notepad-stage" data-writing-state={status} data-playback-mode={mode}
          data-pen-model={note.stationery.penModel} data-paper-style={note.stationery.paperStyle} hidden={!visible}
          style={{ height }} className="notepad-sheet relative overflow-hidden rounded-[10px] border border-[#E1E5ED]">
          <canvas ref={base} className="pointer-events-none absolute left-0 top-0" aria-hidden="true" />
          <canvas ref={active} className="pointer-events-none absolute left-0 top-0" aria-hidden="true" />
          <div ref={selectionLayer} className="pointer-events-none absolute inset-0" aria-hidden="true" />
          {!text && mode !== 'demo' && <span className="paper-empty-hint" aria-hidden="true"
            style={width < 580 ? { left: 25, top: 78 } : { left: 56, top: 92 }}>Type here to begin</span>}
        </div>
        <div hidden={!visible} className="pointer-events-none absolute inset-px z-10">
          <SleekPen penModel={note.stationery.penModel} inkId={note.stationery.inkId} isIdle={status === 'idle'}
            penRef={pen} shadowRef={shadow} contactShadowRef={contact} />
        </div>
        <NoteEditor ref={editorRef} value={text} onPaper={visible} onEdit={onEdit} onHistory={onHistory}
          paperOffset={(x, y) => {
            const layout = model.current?.layout;
            const element = paper.current;
            if (!layout || !element) return text.length;
            const rect = element.getBoundingClientRect();
            return paperOffsetAt(layout, x - rect.left - element.clientLeft, y - rect.top - element.clientTop);
          }}
          onPaperSelection={(range) => {
            selection.current = range;
            wake();
          }} />
      </div>
    </section>
  );
});
