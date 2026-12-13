import { computeNibStrokeWidth } from './penKinematics';
import {
  FONT_OPTIONS,
  INK_OPTIONS,
  NIB_SPECS,
  PEN_MODELS,
  WRITING_STYLES,
  FontId,
  InkId,
  NibWeight,
  PenModelId,
  RenderedStroke,
  WritingStyleId,
} from './types';

export function getInkOption(inkId: InkId) {
  return INK_OPTIONS.find((item) => item.id === inkId) ?? INK_OPTIONS[0];
}

export function getPenModel(penModel: PenModelId) {
  return PEN_MODELS.find((item) => item.id === penModel) ?? PEN_MODELS[0];
}

export function getWritingStyle(styleId: WritingStyleId) {
  return WRITING_STYLES.find((item) => item.id === styleId) ?? WRITING_STYLES[0];
}

export function getFontMeta(fontId: FontId) {
  return FONT_OPTIONS.find((item) => item.id === fontId) ?? FONT_OPTIONS[0];
}

/**
 * Draws a single stroke (complete or partial up to `progress` in [0..1])
 * onto a high-DPI 2D canvas context with authentic nib-geometry rendering:
 * - Imperial Gothic: angled broad-edge chisel ribbon with diamond serifs
 * - Heritage Quill & Sovereign Thick: expressive flex swell & subtle wet-ink gloss
 * - Bauhaus Architectural: razor-crisp uniform technical line weight
 */
export function drawInkStroke(
  ctx: CanvasRenderingContext2D,
  stroke: RenderedStroke,
  progress: number,
  inkId: InkId,
  nibWeight: NibWeight,
  wetness = 0,
  alphaScale = 1,
  penModel: PenModelId = 'meister',
  writingStyle: WritingStyleId = 'effortless'
): void {
  const pts = stroke.points;
  if (pts.length === 0 || progress <= 0.001 || alphaScale <= 0.001) return;

  const ink = getInkOption(inkId);
  const nib = NIB_SPECS[nibWeight];
  const pen = getPenModel(penModel);
  const style = getWritingStyle(writingStyle);
  const color = wetness > 0.28 ? ink.wetColor : ink.color;
  const effectiveBaseWidth = nib.baseWidth * pen.widthFactor;
  const effectivePressureRange = Math.min(
    0.72,
    nib.pressureRange * pen.pressureFactor * style.pressureMultiplier
  );

  ctx.save();
  ctx.lineCap = pen.nibGeometry === 'chisel' ? 'butt' : 'round';
  ctx.lineJoin = 'round';

  // Crisp dots (i, j, period, exclamation, etc.)
  if (stroke.isDot || pts.length < 3) {
    const p = pts[0];
    const dotScale = Math.min(1, progress * 1.4);

    if (pen.nibGeometry === 'chisel') {
      // Gothic diamond dot made by a broad chisel nib
      const r = effectiveBaseWidth * 0.72 * dotScale;
      const ang = pen.chiselAngleRad ?? (38 * Math.PI) / 180;
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.96 * alphaScale;
      ctx.fillStyle = color;
      ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
      ctx.restore();
      return;
    }

    const dotRadius = effectiveBaseWidth * 0.62 * dotScale;

    ctx.globalAlpha = style.haloAlpha * alphaScale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, dotRadius * 1.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.96 * alphaScale;
    ctx.beginPath();
    ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  const maxFloatIndex = Math.min(pts.length - 1, progress * (pts.length - 1));
  const wholeIndex = Math.floor(maxFloatIndex);
  const tailFrac = maxFloatIndex - wholeIndex;

  const activePts: { x: number; y: number; dx: number; dy: number; t: number }[] = [];
  for (let i = 0; i <= wholeIndex; i++) {
    activePts.push(pts[i]);
  }
  if (tailFrac > 0.001 && wholeIndex < pts.length - 1) {
    const a = pts[wholeIndex];
    const b = pts[wholeIndex + 1];
    activePts.push({
      x: a.x + (b.x - a.x) * tailFrac,
      y: a.y + (b.y - a.y) * tailFrac,
      dx: a.dx + (b.dx - a.dx) * tailFrac,
      dy: a.dy + (b.dy - a.dy) * tailFrac,
      t: a.t + (b.t - a.t) * tailFrac,
    });
  }

  if (activePts.length < 2) {
    ctx.restore();
    return;
  }

  // Pass 1: Soft cotton-paper ink absorption micro-halo (minimal for crisp technical drafter)
  const haloAlpha =
    pen.nibGeometry === 'needle' ? style.haloAlpha * 0.35 : style.haloAlpha;
  ctx.globalAlpha = haloAlpha * alphaScale;
  ctx.strokeStyle = color;
  ctx.lineWidth = effectiveBaseWidth * (pen.nibGeometry === 'needle' ? 1.15 : 1.38);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(activePts[0].x, activePts[0].y);
  for (let i = 1; i < activePts.length; i++) {
    ctx.lineTo(activePts[i].x, activePts[i].y);
  }
  ctx.stroke();

  // Pass 2: Main archival ink stroke
  if (pen.nibGeometry === 'chisel') {
    // True broad-edge calligraphic ribbon: extrude angled chisel quads along the path
    const chiselAngle = pen.chiselAngleRad ?? (38 * Math.PI) / 180;
    const halfNib = effectiveBaseWidth * 0.72;
    const ox = Math.cos(chiselAngle) * halfNib;
    const oy = Math.sin(chiselAngle) * halfNib;

    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.globalAlpha = (wetness > 0.12 ? 0.97 : 0.92) * alphaScale;

    for (let i = 0; i < activePts.length - 1; i++) {
      const a = activePts[i];
      const b = activePts[i + 1];
      const tMid = (a.t + b.t) * 0.5;
      const endScale =
        0.78 + 0.22 * Math.sin(Math.min(1, Math.min(tMid / 0.08, (1 - tMid) / 0.08)) * (Math.PI / 2));
      const ex = ox * endScale;
      const ey = oy * endScale;

      ctx.beginPath();
      ctx.moveTo(a.x - ex, a.y - ey);
      ctx.lineTo(a.x + ex, a.y + ey);
      ctx.lineTo(b.x + ex, b.y + ey);
      ctx.lineTo(b.x - ex, b.y - ey);
      ctx.closePath();
      ctx.fill();

      // Hairline spine so parallel strokes never break visually
      ctx.lineWidth = Math.max(0.65, effectiveBaseWidth * 0.24);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = (wetness > 0.12 ? 0.98 : 0.93) * alphaScale;

    for (let i = 0; i < activePts.length - 1; i++) {
      const a = activePts[i];
      const b = activePts[i + 1];
      const tMid = (a.t + b.t) * 0.5;

      const sketchPulse =
        writingStyle === 'sketch' ? 1 + Math.sin(tMid * 22 + a.x * 0.15) * 0.08 : 1;

      const width = computeNibStrokeWidth({
        baseWidth: nib.baseWidth,
        pressureRange: effectivePressureRange,
        dx: b.dx,
        dy: b.dy,
        tMid,
        taperDepth: style.taperDepth,
        pen,
        sketchPulse,
      });

      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // Pass 3: Subtle metallic sheen highlight for Burnished Gold ink or wet drying gleam
  if ((ink.sheenColor || wetness > 0.18) && activePts.length > 2) {
    ctx.lineCap = 'round';
    if (ink.sheenColor) {
      ctx.strokeStyle = ink.sheenColor;
      ctx.globalAlpha = 0.55 * alphaScale;
      ctx.lineWidth = Math.max(0.55, effectiveBaseWidth * 0.34);
      ctx.beginPath();
      ctx.moveTo(activePts[0].x - 0.3, activePts[0].y - 0.35);
      for (let i = 1; i < activePts.length; i++) {
        ctx.lineTo(activePts[i].x - 0.3, activePts[i].y - 0.35);
      }
      ctx.stroke();
    }

    if (wetness > 0.18) {
      // Wet specular liquid sheen that gently fades as the ink dries into paper
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.globalAlpha = Math.min(0.65, wetness * 0.55) * alphaScale;
      ctx.lineWidth = Math.max(0.5, effectiveBaseWidth * 0.28);
      ctx.beginPath();
      ctx.moveTo(activePts[0].x - 0.35, activePts[0].y - 0.4);
      for (let i = 1; i < activePts.length; i++) {
        ctx.lineTo(activePts[i].x - 0.35, activePts[i].y - 0.4);
      }
      ctx.stroke();

      // Tiny glossy wet ink pool directly beneath the active nib tip
      const tip = activePts[activePts.length - 1];
      ctx.globalAlpha = wetness * 0.22 * alphaScale;
      ctx.fillStyle = ink.wetColor;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, effectiveBaseWidth * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Ultra-lightweight single-path drying gloss pass for recently committed strokes.
 */
export function drawWetInkSheen(
  ctx: CanvasRenderingContext2D,
  stroke: RenderedStroke,
  inkId: InkId,
  nibWeight: NibWeight,
  wetness: number,
  penModel: PenModelId
): void {
  const pts = stroke.points;
  if (pts.length < 2 || wetness <= 0.02) return;
  const ink = getInkOption(inkId);
  const nib = NIB_SPECS[nibWeight];
  const pen = getPenModel(penModel);
  const baseW = nib.baseWidth * pen.widthFactor;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink.wetColor;
  ctx.globalAlpha = wetness * 0.28;
  ctx.lineWidth = baseW * 0.92;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.globalAlpha = wetness * 0.45;
  ctx.lineWidth = Math.max(0.45, baseW * 0.24);
  ctx.beginPath();
  ctx.moveTo(pts[0].x - 0.35, pts[0].y - 0.35);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i].x - 0.35, pts[i].y - 0.35);
  }
  ctx.lineTo(pts[pts.length - 1].x - 0.35, pts[pts.length - 1].y - 0.35);
  ctx.stroke();
  ctx.restore();
}
