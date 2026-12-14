import { buildRenderedStrokes, GLYPH_BASELINE, hasStrokeGlyph, measureGlyphAdvance } from './glyphs';
import { drawInkStroke, getInkOption } from './inkRenderer';
import { noteText, type InkRun, type Stationery } from '../notes/document';
import { drawPaperGround, drawThemeOrnaments } from './themeArt';
import { getNotebookTheme, titleFont } from './themes';
import type { WrittenCharacter } from './types';

interface PaperGlyph extends WrittenCharacter { offset: number }

export interface PaperLayout {
  width: number;
  height: number;
  margin: number;
  header: number;
  lineHeight: number;
  size: number;
  lineCount: number;
  glyphs: PaperGlyph[];
  cursor: { x: number; y: number; line: number };
  text: string;
}

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const FALLBACK_FONT = 'Georgia, serif';
export function graphemeCount(text: string) {
  let count = 0;
  for (const _ of segmenter.segment(text)) count++;
  return count;
}
export const lineBaseline = (layout: Pick<PaperLayout, 'header' | 'lineHeight' | 'size'>, line: number) =>
  layout.header + 12 + line * layout.lineHeight + GLYPH_BASELINE * layout.size;

function firstGlyph(layout: PaperLayout, before: (glyph: PaperGlyph) => boolean) {
  let start = 0;
  let end = layout.glyphs.length;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (before(layout.glyphs[middle])) start = middle + 1;
    else end = middle;
  }
  return start;
}

export function paperCaret(layout: PaperLayout, offset: number) {
  const index = firstGlyph(layout, (glyph) => glyph.offset + glyph.char.length <= offset);
  const glyph = layout.glyphs[index];
  if (!glyph) return layout.cursor;
  return { line: glyph.line, x: glyph.x, y: lineBaseline(layout, glyph.line) };
}

export function paperOffsetAt(layout: PaperLayout, x: number, y: number) {
  const line = Math.max(0, Math.floor((y - layout.header - 12) / layout.lineHeight));
  const start = firstGlyph(layout, (glyph) => glyph.line < line);
  let offset = layout.glyphs[start]?.offset ?? layout.text.length;
  for (let index = start; index < layout.glyphs.length; index++) {
    const glyph = layout.glyphs[index];
    if (glyph.line !== line || glyph.isNewline || x < glyph.x + glyph.advance / 2) break;
    offset = glyph.offset + glyph.char.length;
  }
  return offset;
}

export function paperSelection(layout: PaperLayout, start: number, end: number, minY: number, maxY: number) {
  const first = firstGlyph(layout, (glyph) => glyph.offset + glyph.char.length <= start || glyph.y + layout.size < minY);
  const rows: { line: number; x: number; y: number; width: number }[] = [];
  for (let index = first; index < layout.glyphs.length; index++) {
    const glyph = layout.glyphs[index];
    if (glyph.offset >= end || glyph.y > maxY) break;
    const width = Math.max(glyph.advance, layout.size * 0.25);
    const row = rows.at(-1);
    if (row?.line === glyph.line) row.width = glyph.x + width - row.x;
    else rows.push({ line: glyph.line, x: glyph.x, y: glyph.y, width });
  }
  return rows;
}

export function paperLayout(
  runs: InkRun[], stationery: Stationery, width: number,
  measure: (text: string, font: string) => number, previous?: PaperLayout,
): PaperLayout {
  const compact = width < 580;
  const size = compact ? 28 : 36;
  const lineHeight = compact ? 42 : 50;
  const header = compact ? 58 : 70;
  const margin = compact ? 25 : 56;
  const metrics = { width, margin, header, size, lineHeight };
  const text = noteText(runs);
  const glyphs = previous ? previous.glyphs.slice() : [];
  let line = previous?.cursor.line ?? 0;
  let x = previous?.cursor.x ?? margin;
  let runIndex = 0;
  let runEnd = runs[0]?.text.length ?? 0;
  const start = previous?.text.length ?? 0;

  for (const { segment: char, index } of segmenter.segment(text.slice(start))) {
    while (index + start >= runEnd && runIndex + 1 < runs.length) runEnd += runs[++runIndex].text.length;
    const isNewline = char === '\n' || char === '\r\n';
    const isSpace = !isNewline && /^\s$/u.test(char);
    const fallback = !isNewline && !isSpace && !hasStrokeGlyph(char);
    const advance = isNewline ? 0 : fallback
      ? Math.max(size * 0.3, measure(char, `${size * 0.72}px ${FALLBACK_FONT}`) + 1.5)
      : measureGlyphAdvance(isSpace && char !== '\t' ? ' ' : char, size, stationery.fontId);

    if (!isSpace && !isNewline && x + advance > width - margin && x > margin) {
      line++;
      x = margin;
    }

    const y = header + 12 + line * lineHeight;
    const strokes = isSpace || isNewline || fallback ? [] : buildRenderedStrokes(
      char, x, y, size, glyphs.length + 1, stationery.fontId, stationery.writingStyle,
    ).strokes;
    glyphs.push({ ...stationery, id: glyphs.length + 1, offset: index + start, char, line, x, y, advance, strokes,
      inkId: runs[runIndex]?.inkId ?? stationery.inkId, isNewline, isSpace });

    x += advance;
    if (isNewline || (isSpace && x > width - margin - size * 1.35)) {
      line++;
      x = margin;
    }
  }

  const lineCount = Math.max(12, line + 4);
  return { ...metrics, text, glyphs, lineCount,
    height: header + 12 + lineCount * lineHeight + 31,
    cursor: { line, x, y: lineBaseline(metrics, line) } };
}

export function createPaperLayout(runs: InkRun[], stationery: Stationery, width: number, previous?: PaperLayout) {
  const ctx = document.createElement('canvas').getContext('2d');
  return paperLayout(runs, stationery, width, (text, font) => {
    if (!ctx) return text.length * 18;
    ctx.font = font;
    return ctx.measureText(text).width;
  }, previous);
}

export function drawGlyph(ctx: CanvasRenderingContext2D, glyph: WrittenCharacter, size: number, strokeIndex = Infinity, progress = 1) {
  if (glyph.isNewline || glyph.isSpace) return;
  if (!glyph.strokes.length) {
    ctx.font = `${size * 0.72}px ${FALLBACK_FONT}`;
    ctx.fillStyle = getInkOption(glyph.inkId).color;
    ctx.fillText(glyph.char, glyph.x, glyph.y + size * GLYPH_BASELINE);
    return;
  }
  for (let i = 0; i < glyph.strokes.length && i <= strokeIndex; i++) {
    drawInkStroke(ctx, glyph.strokes[i], i === strokeIndex ? progress : 1, glyph.inkId, glyph.nibWeight,
      i === strokeIndex ? 0.85 : 0, 1, glyph.penModel, glyph.writingStyle);
  }
}

export function drawWrittenRange(ctx: CanvasRenderingContext2D, layout: PaperLayout,
  from: number, to: number, top = 0, bottom = layout.height) {
  const glyphs = layout.glyphs;
  let start = from;
  let stop = to;
  while (start < stop) {
    const mid = Math.floor((start + stop) / 2);
    if (glyphs[mid].y + layout.lineHeight < top) start = mid + 1;
    else stop = mid;
  }
  for (let i = start; i < to && glyphs[i].y < bottom; i++) drawGlyph(ctx, glyphs[i], layout.size);
}

export function drawPaper(ctx: CanvasRenderingContext2D, layout: PaperLayout, stationery: Stationery,
  title: string, date: string, top = 0, bottom = layout.height) {
  const { width, height, header, lineCount, lineHeight, margin, size } = layout;
  const { paperStyle } = stationery;
  const theme = getNotebookTheme(stationery.notebookTheme);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, top, width, bottom - top); ctx.clip();
  drawPaperGround(ctx, layout, theme, top, bottom);
  const line = (x: number, y: number, x2: number, y2: number) => {
    ctx.moveTo(x, y); ctx.lineTo(x2, y2);
  };
  const left = margin - 12;
  const right = width - left;
  const lastY = Math.min(bottom, height - 24);
  const firstY = Math.max(top, header);
  ctx.lineWidth = 1;
  if (paperStyle === 'ruled' || paperStyle === 'calligraphy') {
    const guides = paperStyle === 'calligraphy';
    const firstLine = Math.max(0, Math.floor((top - header) / lineHeight) - 1);
    const lastLine = Math.min(lineCount, Math.ceil((bottom - header) / lineHeight) + 1);
    ctx.strokeStyle = theme.rule;
    ctx.beginPath();
    for (let i = firstLine; i < lastLine; i++) {
      const y = lineBaseline(layout, i) + 1;
      line(left, y, right, y);
    }
    ctx.stroke();
    ctx.beginPath();
    if (guides) {
      ctx.save();
      ctx.beginPath(); ctx.rect(left, firstY, right - left, Math.max(0, lastY - firstY)); ctx.clip();
      ctx.strokeStyle = theme.guide;
      ctx.beginPath();
      const drift = (lastY - firstY) * 0.4;
      for (let x = left - (firstY - header) * 0.4 % 36; x <= right + drift; x += 36) {
        line(x, firstY, x - drift, lastY);
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = theme.rule;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = firstLine; i < lastLine; i++) {
        const y = lineBaseline(layout, i) + 1;
        line(left, y - size * 0.34, right, y - size * 0.34);
        line(left, y - size * 0.62, right, y - size * 0.62);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = theme.marginRule;
      ctx.globalAlpha = theme.id === 'modern' ? 1 : 0.55;
      line(margin - 16, firstY, margin - 16, lastY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (paperStyle === 'grid' || paperStyle === 'dot') {
    const dots = paperStyle === 'dot';
    const step = dots ? 24 : 16;
    const y0 = header + 8;
    const index = Math.max(0, Math.ceil((firstY - y0) / step));
    ctx.strokeStyle = theme.grid;
    ctx.fillStyle = theme.dot;
    ctx.beginPath();
    for (let y = y0 + step * index; y < lastY; y += step) {
      if (dots) {
        for (let x = left; x <= right; x += step) ctx.fillRect(x, y, 1.5, 1.5);
      } else line(left, y, right, y);
    }
    if (!dots) {
      for (let x = left; x <= right; x += step) line(x, Math.max(firstY, y0), x, lastY);
      ctx.stroke();
    }
  }
  drawThemeOrnaments(ctx, layout, theme);
  if (top <= header) {
    const compact = width < 580;
    if (theme.id === 'modern') {
      ctx.strokeStyle = theme.headerRule;
      ctx.lineWidth = 1;
      ctx.beginPath(); line(0, header, width, header); ctx.stroke();
    } else if (theme.id !== 'bauhaus') {
      ctx.fillStyle = theme.headerRule;
      ctx.fillRect(left, header - 0.5, right - left, theme.id === 'gothic' ? 1.5 : 1);
    }
    const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    ctx.fillStyle = theme.title.color;
    ctx.font = titleFont(theme, compact ? 0.9 : 1);
    if ('letterSpacing' in spaced) spaced.letterSpacing = `${theme.title.tracking ?? 0}px`;
    ctx.fillText(theme.title.upper ? title.toUpperCase() : title, margin,
      header * 0.55 + (theme.title.size - 15) * 0.28, Math.max(64, width - margin * 2 - 114));
    if ('letterSpacing' in spaced) spaced.letterSpacing = '0px';
    ctx.fillStyle = theme.dateColor;
    ctx.textAlign = 'right';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(date, width - margin, header * 0.55);
  }
  ctx.restore();
}
