import { PenModelId, PenModelOption, PEN_MODELS } from './types';

/**
 * C2-continuous quintic easing (zero velocity and zero acceleration at endpoints).
 * Eliminates harsh start/stop snaps during inter-stroke and inter-character glides.
 */
export function smootherstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Maps legacy saved PenModelId values cleanly to the expanded collection.
 */
export function normalizePenModelId(raw: string | undefined): PenModelId {
  if (!raw) return 'meister';
  if (raw === 'technical') return 'architect';
  if (raw === 'rollerball') return 'brass';
  const match = PEN_MODELS.find((p) => p.id === raw);
  return match ? match.id : 'meister';
}

export interface HermiteBridgeParams {
  fromX: number;
  fromY: number;
  fromDx: number;
  fromDy: number;
  toX: number;
  toY: number;
  toDx: number;
  toDy: number;
  arcLiftY: number;
}

/**
 * Evaluates a smooth cubic Hermite air-bridge connecting the exit tangent of one stroke
 * to the entry tangent of the next stroke, with a whisper-subtle vertical arc.
 */
export function evaluateHermiteBridge(
  params: HermiteBridgeParams,
  rawU: number
): { x: number; y: number; liftEnvelope: number } {
  const u = smootherstep(rawU);
  const { fromX, fromY, fromDx, fromDy, toX, toY, toDx, toDy, arcLiftY } = params;
  const dist = Math.hypot(toX - fromX, toY - fromY);

  // Tangent handle magnitude scales gracefully with distance, capped so short hops never loop
  const handle = Math.min(28, dist * 0.32);
  const m0x = fromDx * handle;
  const m0y = fromDy * handle;
  const m1x = toDx * handle;
  const m1y = toDy * handle;

  const u2 = u * u;
  const u3 = u2 * u;

  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  const arc = u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI);
  const x = h00 * fromX + h10 * m0x + h01 * toX + h11 * m1x;
  const y = h00 * fromY + h10 * m0y + h01 * toY + h11 * m1y + arc * arcLiftY;

  return { x, y, liftEnvelope: arc };
}

/**
 * Computes normalized local curvature [0..1] for every point in a stroke so the
 * calligrapher naturally slows around tight corners and glides smoothly on open curves.
 */
export function computeStrokeCurvatures(
  points: { dx: number; dy: number }[]
): number[] {
  const n = points.length;
  if (n === 0) return [];
  if (n < 3) return new Array(n).fill(0);

  const raw: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = points[i - 1];
    const b = points[i + 1];
    const dot = Math.max(-1, Math.min(1, a.dx * b.dx + a.dy * b.dy));
    const angle = Math.acos(dot); // 0 = straight, PI = full reversal
    raw[i] = Math.min(1, angle / 1.15);
  }
  raw[0] = raw[1] * 0.5;
  raw[n - 1] = raw[n - 2] * 0.5;

  // Light 3-point smoothing so velocity modulation never stutters
  const smoothed: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const prev = raw[Math.max(0, i - 1)];
    const cur = raw[i];
    const next = raw[Math.min(n - 1, i + 1)];
    smoothed[i] = prev * 0.25 + cur * 0.5 + next * 0.25;
  }
  return smoothed;
}

/**
 * Computes unhurried, curvature-aware calligraphic stroke speed in pixels/sec.
 * When a user types ahead rapidly, applies a gentle, bounded catch-up curve so
 * the pen stays responsive while still visibly tracing every letterform.
 */
export function computeCalligraphicVelocity(options: {
  motionSpeed: number;
  penPaceFactor: number;
  strokeProgress: number;
  localCurvature: number;
  queueDepth: number;
  isLiveTyping: boolean;
  isReducedMotion: boolean;
}): number {
  const {
    motionSpeed,
    penPaceFactor,
    strokeProgress,
    localCurvature,
    queueDepth,
    isLiveTyping,
    isReducedMotion,
  } = options;

  if (isReducedMotion) {
    return 2400;
  }

  // Master calligrapher base velocity: calm, legible ~185 px/s at 1.0x
  const basePxPerSec = 185 * motionSpeed * penPaceFactor;

  // Gentle ease-in and ease-out on every stroke (never abrupt)
  const endEase = 0.74 + 0.34 * Math.sin(Math.max(0, Math.min(1, strokeProgress)) * Math.PI);

  // Decelerate smoothly into tight curves/hairpins like a steady nib
  const curveBrake = 1 - Math.max(0, Math.min(1, localCurvature)) * 0.34;

  // Smooth adaptive catch-up only when live typing builds a queue
  const queueCatchup = isLiveTyping
    ? 1 + Math.min(1.55, queueDepth * 0.28)
    : 1 + Math.min(0.35, Math.max(0, queueDepth - 30) * 0.004);

  return Math.max(65, basePxPerSec * endEase * curveBrake * queueCatchup);
}

/**
 * Computes whisper-low glide duration and lift height for transitions between
 * strokes, characters, and line returns. Keeps lift tiny between nearby strokes
 * so the pen glides smoothly rather than bouncing up and down.
 */
export function computeGlideTransition(options: {
  distancePx: number;
  kind: 'intra-char' | 'inter-char' | 'space' | 'newline' | 'backspace';
  motionSpeed: number;
  queueDepth: number;
  isReducedMotion: boolean;
}): { durationMs: number; peakLift: number; arcLiftY: number } {
  const { distancePx, kind, motionSpeed, queueDepth, isReducedMotion } = options;

  if (isReducedMotion) {
    return { durationMs: 12, peakLift: 0.04, arcLiftY: 0 };
  }

  const speedDiv = Math.max(0.45, motionSpeed) * (1 + Math.min(1.1, queueDepth * 0.16));

  if (kind === 'newline') {
    return {
      durationMs: Math.min(390, Math.max(210, (distancePx * 0.42 + 115) / speedDiv)),
      peakLift: 0.38,
      arcLiftY: -8,
    };
  }

  if (kind === 'backspace') {
    return {
      durationMs: Math.min(130, Math.max(75, (distancePx * 0.3 + 45) / speedDiv)),
      peakLift: 0.22,
      arcLiftY: -3,
    };
  }

  if (kind === 'space') {
    return {
      durationMs: Math.min(125, Math.max(68, (distancePx * 1.45 + 36) / speedDiv)),
      peakLift: 0.14,
      arcLiftY: -1.8,
    };
  }

  if (kind === 'intra-char') {
    // Micro-feather glide between strokes of the same glyph (e.g. t stem -> bar)
    return {
      durationMs: Math.min(110, Math.max(52, (distancePx * 1.6 + 26) / speedDiv)),
      peakLift: Math.min(0.14, 0.06 + distancePx * 0.0022),
      arcLiftY: -1.2,
    };
  }

  // 'inter-char': gliding from the end of one letter to the start of the next
  const isLongJump = distancePx > 85;
  return {
    durationMs: isLongJump
      ? Math.min(310, Math.max(150, (distancePx * 0.48 + 70) / speedDiv))
      : Math.min(105, Math.max(46, (distancePx * 1.45 + 22) / speedDiv)),
    peakLift: isLongJump
      ? 0.3
      : Math.min(0.13, 0.05 + distancePx * 0.0018),
    arcLiftY: isLongJump ? -6 : -1.1,
  };
}

/**
 * Master calligrapher wrist-posture angular damper.
 * Keeps the pen barrel poised and rock-steady with tiny, fluid micro-sway
 * (strictly bounded within ±1.6° during strokes so the barrel never wags or jiggles).
 */
export function stepPoisedPenTilt(options: {
  currentTilt: number;
  strokeDx: number;
  strokeDy: number;
  lift: number;
  tiltEnergy: number;
  isTouchingPaper: boolean;
  dtSec: number;
}): number {
  const { currentTilt, strokeDx, strokeDy, lift, tiltEnergy, isTouchingPaper, dtSec } = options;

  // Trained calligraphers hold a remarkably steady nib angle; only subtle wrist sway occurs
  const rawTarget = isTouchingPaper
    ? (strokeDx * 0.72 + strokeDy * 0.38) * Math.min(1.0, tiltEnergy)
    : lift * 1.4;

  const clampedTarget = Math.max(-1.6, Math.min(1.8, rawTarget));

  // Critically smooth exponential damping (slow enough to filter out high-frequency letter loops)
  const smoothingRate = isTouchingPaper ? 4.2 : 3.2;
  const alpha = 1 - Math.exp(-smoothingRate * Math.max(0.001, dtSec));
  return currentTilt + (clampedTarget - currentTilt) * alpha;
}

/**
 * Computes stroke width at a segment taking into account pen nib geometry:
 * - 'chisel' (Imperial Gothic): Authentic broad-edge calligraphy ribbon width based
 *   on the angle between stroke tangent and the chisel nib edge.
 * - 'flex' (Feather Quill, Sovereign Thick): Expressive downstroke swell & hairline upstroke.
 * - 'needle' (Bauhaus Architectural): Crisp, nearly uniform technical line width.
 * - 'standard': Smooth fountain-pen directional modulation.
 */
export function computeNibStrokeWidth(options: {
  baseWidth: number;
  pressureRange: number;
  dx: number;
  dy: number;
  tMid: number;
  taperDepth: number;
  pen: PenModelOption;
  sketchPulse?: number;
}): number {
  const { baseWidth, pressureRange, dx, dy, tMid, taperDepth, pen, sketchPulse = 1 } = options;

  const entryTaper = Math.min(1, tMid / 0.09);
  const exitTaper = Math.min(1, (1 - tMid) / 0.11);
  const minTaper = 1 - taperDepth;
  const taper =
    minTaper + taperDepth * Math.sin((Math.min(entryTaper, exitTaper) * Math.PI) / 2);

  const effectiveBase = baseWidth * pen.widthFactor;

  if (pen.nibGeometry === 'chisel') {
    const nibAngle = pen.chiselAngleRad ?? (38 * Math.PI) / 180;
    const contrast = pen.chiselContrast ?? 0.64;
    const strokeAngle = Math.atan2(dy, dx);
    // Broadest when stroke travels perpendicular to the chisel edge; thinnest when parallel
    const perpFactor = Math.abs(Math.sin(strokeAngle - nibAngle));
    const minFactor = 1 - contrast;
    const chiselFactor = minFactor + (1.36 - minFactor) * perpFactor;
    return Math.max(0.6, effectiveBase * chiselFactor * (0.86 + 0.14 * taper) * sketchPulse);
  }

  if (pen.nibGeometry === 'needle') {
    // Crisp technical drafting pen: minimal width drift, sharp entry/exit
    const subtlePressure = 1 + dy * Math.min(0.08, pressureRange * 0.25);
    const techTaper = 0.92 + 0.08 * taper;
    return Math.max(0.65, effectiveBase * subtlePressure * techTaper);
  }

  if (pen.nibGeometry === 'flex') {
    // Expressive flex nib: graceful hairline on upstrokes (dy < 0), rich swell on downstrokes (dy > 0)
    const downBoost = dy > 0 ? dy * pressureRange * 1.18 : dy * pressureRange * 0.62;
    const flexFactor = Math.max(0.46, 1 + downBoost);
    return Math.max(0.55, effectiveBase * flexFactor * taper * sketchPulse);
  }

  // Standard smooth fountain nib
  const pressure = 1 + dy * pressureRange;
  return Math.max(0.65, effectiveBase * pressure * taper * sketchPulse);
}
