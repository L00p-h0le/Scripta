import { normalizePenModelId } from '../engine/penKinematics';
import { DEFAULT_THEME, NOTEBOOK_THEMES, type NotebookThemeId } from '../engine/themes';
import {
  FONT_OPTIONS, INK_OPTIONS, NIB_SPECS, WRITING_STYLES,
  type FontId, type InkId, type NibWeight, type PaperStyle, type PenModelId, type WritingStyleId,
} from '../engine/types';

export interface Stationery {
  inkId: InkId;
  nibWeight: NibWeight;
  penModel: PenModelId;
  fontId: FontId;
  writingStyle: WritingStyleId;
  motionSpeed: number;
  paperStyle: PaperStyle;
  notebookTheme: NotebookThemeId;
}

export interface InkRun { text: string; inkId: InkId }

export interface Note {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  revision: number;
  stationery: Stationery;
  runs: InkRun[];
}

export interface Selection { start: number; end: number }

export const DEFAULT_TITLE = 'Untitled note';
export const DEFAULT_STATIONERY: Stationery = {
  inkId: 'obsidian', nibWeight: 'medium', penModel: 'meister', fontId: 'classic',
  writingStyle: 'effortless', motionSpeed: 1, paperStyle: 'ruled', notebookTheme: DEFAULT_THEME,
};

const PAPER_STYLES: PaperStyle[] = ['ruled', 'calligraphy', 'grid', 'dot', 'blank'];
const NIB_WEIGHTS = Object.keys(NIB_SPECS) as NibWeight[];
const getOption = <T extends string>(options: { id: T }[], value: unknown, fallback: T) =>
  options.find(({ id }) => id === value)?.id ?? fallback;

export function normalizeStationery(value: unknown): Stationery {
  const saved = (value ?? {}) as Partial<Record<keyof Stationery, unknown>>;
  const defaults = DEFAULT_STATIONERY;
  // "Parchment" used to be a paper stock; it is now the Renaissance theme on unruled paper.
  const parchment = saved.paperStyle === 'parchment';
  return {
    inkId: getOption(INK_OPTIONS, saved.inkId, defaults.inkId),
    nibWeight: NIB_WEIGHTS.find((id) => id === saved.nibWeight) ?? defaults.nibWeight,
    penModel: normalizePenModelId(typeof saved.penModel === 'string' ? saved.penModel : undefined),
    fontId: getOption(FONT_OPTIONS, saved.fontId, defaults.fontId),
    writingStyle: getOption(WRITING_STYLES, saved.writingStyle, defaults.writingStyle),
    motionSpeed: typeof saved.motionSpeed === 'number' && saved.motionSpeed >= 0.5 && saved.motionSpeed <= 2.2
      ? saved.motionSpeed : defaults.motionSpeed,
    paperStyle: parchment ? 'blank' : PAPER_STYLES.find((id) => id === saved.paperStyle) ?? defaults.paperStyle,
    notebookTheme: getOption(NOTEBOOK_THEMES, saved.notebookTheme, parchment ? 'renaissance' : defaults.notebookTheme),
  };
}

export function createNote(stationery = DEFAULT_STATIONERY, text = ''): Note {
  const now = Date.now();
  return {
    id: crypto.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`,
    title: DEFAULT_TITLE,
    createdAt: now,
    updatedAt: now,
    revision: 0,
    stationery: { ...stationery },
    runs: text ? [{ text: text.replace(/\r\n?/g, '\n'), inkId: stationery.inkId }] : [],
  };
}

export function legacyNote(storage: Pick<Storage, 'getItem'>): Note {
  let text = '';
  let stationery = DEFAULT_STATIONERY;
  try { text = storage.getItem('scripta:note:v1') ?? ''; } catch { /* Storage is optional. */ }
  try {
    const raw = storage.getItem('scripta:prefs:v3') ?? storage.getItem('scripta:prefs:v2');
    if (raw) stationery = normalizeStationery(JSON.parse(raw));
  } catch { /* Preserve the note even when its settings are invalid. */ }
  return createNote(stationery, text);
}

export const noteTitle = (note: Note) => note.title.trim() || DEFAULT_TITLE;
export const noteText = (runs: InkRun[]) => runs.map(({ text }) => text).join('');

export function textReplacement(before: string, after: string, selection?: Selection, caret?: number) {
  if (selection) {
    const { start, end } = selection;
    const inserted = after.length - before.length + end - start;
    if (inserted >= 0 && after.startsWith(before.slice(0, start)) &&
      after.slice(start + inserted) === before.slice(end)) {
      return { start, end, text: after.slice(start, start + inserted) };
    }
  }

  let start = 0;
  let oldEnd = before.length;
  let newEnd = after.length;
  const prefixLimit = Math.min(oldEnd, newEnd, caret ?? Infinity);
  while (start < prefixLimit && before[start] === after[start]) start++;
  while (oldEnd > start && newEnd > start && before[oldEnd - 1] === after[newEnd - 1]) {
    oldEnd--;
    newEnd--;
  }
  return { start, end: oldEnd, text: after.slice(start, newEnd) };
}

export function replaceInkRuns(runs: InkRun[], start: number, end: number, text: string, inkId: InkId): InkRun[] {
  const next: InkRun[] = [];
  const append = (piece: string, ink: InkId) => {
    if (!piece) return;
    const last = next.at(-1);
    if (last?.inkId === ink) last.text += piece;
    else next.push({ text: piece, inkId: ink });
  };
  let offset = 0;
  let inserted = false;
  for (const run of runs) {
    const localStart = start - offset;
    const localEnd = end - offset;
    if (localStart > 0) append(run.text.slice(0, localStart), run.inkId);
    const runEnd = offset + run.text.length;
    if (!inserted && runEnd >= start) {
      append(text, inkId);
      inserted = true;
    }
    if (localEnd < run.text.length) append(run.text.slice(Math.max(0, localEnd)), run.inkId);
    offset = runEnd;
  }
  if (!inserted) append(text, inkId);
  return next;
}
