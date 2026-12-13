import { SampledStroke, StrokePoint } from './types';

interface RawPoint {
  x: number;
  y: number;
}

/**
 * Parses a clean subset of SVG path syntax (M, L, Q, C) into uniformly
 * arc-length-parameterized points with smooth tangent vectors.
 */
export function sampleSvgPath(d: string, targetStep = 0.014): SampledStroke {
  const tokens = d.match(/[MLQCmlqc]|-?\d*\.?\d+/g);
  if (!tokens || tokens.length === 0) {
    return { points: [], length: 0 };
  }

  const raw: RawPoint[] = [];
  let idx = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;

  const readNum = () => {
    const val = parseFloat(tokens[idx]);
    idx += 1;
    return Number.isNaN(val) ? 0 : val;
  };

  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (/^[MLQCmlqc]$/.test(tok)) {
      cmd = tok;
      idx += 1;
    }

    if (cmd === 'M') {
      cx = readNum();
      cy = readNum();
      raw.push({ x: cx, y: cy });
      cmd = 'L';
    } else if (cmd === 'L') {
      const nx = readNum();
      const ny = readNum();
      const dist = Math.hypot(nx - cx, ny - cy);
      const steps = Math.max(2, Math.ceil(dist / 0.01));
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        raw.push({ x: cx + (nx - cx) * u, y: cy + (ny - cy) * u });
      }
      cx = nx;
      cy = ny;
    } else if (cmd === 'Q') {
      const qx = readNum();
      const qy = readNum();
      const nx = readNum();
      const ny = readNum();
      const approxLen = Math.hypot(qx - cx, qy - cy) + Math.hypot(nx - qx, ny - qy);
      const steps = Math.max(8, Math.ceil(approxLen / 0.008));
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const inv = 1 - u;
        const x = inv * inv * cx + 2 * inv * u * qx + u * u * nx;
        const y = inv * inv * cy + 2 * inv * u * qy + u * u * ny;
        raw.push({ x, y });
      }
      cx = nx;
      cy = ny;
    } else if (cmd === 'C') {
      const c1x = readNum();
      const c1y = readNum();
      const c2x = readNum();
      const c2y = readNum();
      const nx = readNum();
      const ny = readNum();
      const approxLen =
        Math.hypot(c1x - cx, c1y - cy) +
        Math.hypot(c2x - c1x, c2y - c1y) +
        Math.hypot(nx - c2x, ny - c2y);
      const steps = Math.max(12, Math.ceil(approxLen / 0.008));
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const inv = 1 - u;
        const x =
          inv * inv * inv * cx +
          3 * inv * inv * u * c1x +
          3 * inv * u * u * c2x +
          u * u * u * nx;
        const y =
          inv * inv * inv * cy +
          3 * inv * inv * u * c1y +
          3 * inv * u * u * c2y +
          u * u * u * ny;
        raw.push({ x, y });
      }
      cx = nx;
      cy = ny;
    } else {
      idx += 1;
    }
  }

  if (raw.length === 0) {
    return { points: [], length: 0 };
  }

  // Compute cumulative arc length
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < raw.length; i++) {
    const seg = Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    total += seg;
    cumLen.push(total);
  }

  // Handle single-point or ultra-short dots (e.g., i, j, period, colon)
  if (total < 0.045) {
    const p0 = raw[0];
    const p1 = raw[raw.length - 1];
    const points: StrokePoint[] = [
      { x: p0.x, y: p0.y, dx: 0.7, dy: 0.7, s: 0, t: 0 },
      { x: p1.x + 0.012, y: p1.y + 0.012, dx: 0.7, dy: 0.7, s: 0.02, t: 1 },
    ];
    return { points, length: 0.035, isDot: true };
  }

  // Uniformly resample by arc length for silky constant pen glide
  const sampleCount = Math.max(6, Math.ceil(total / targetStep));
  const resampled: RawPoint[] = [];
  let segIdx = 0;

  for (let i = 0; i <= sampleCount; i++) {
    const targetS = (i / sampleCount) * total;
    while (segIdx < cumLen.length - 2 && cumLen[segIdx + 1] < targetS) {
      segIdx += 1;
    }
    const s0 = cumLen[segIdx];
    const s1 = cumLen[segIdx + 1];
    const frac = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
    const p0 = raw[segIdx];
    const p1 = raw[segIdx + 1];
    resampled.push({
      x: p0.x + (p1.x - p0.x) * frac,
      y: p0.y + (p1.y - p0.y) * frac,
    });
  }

  // Build final stroke points with smooth centered tangents
  const points: StrokePoint[] = resampled.map((pt, i) => {
    const prev = resampled[Math.max(0, i - 1)];
    const next = resampled[Math.min(resampled.length - 1, i + 1)];
    const vx = next.x - prev.x;
    const vy = next.y - prev.y;
    const mag = Math.hypot(vx, vy) || 1;
    const t = i / sampleCount;
    return {
      x: pt.x,
      y: pt.y,
      dx: vx / mag,
      dy: vy / mag,
      s: t * total,
      t,
    };
  });

  return { points, length: total, isDot: false };
}

/**
 * Evaluates a point and tangent along a uniformly sampled stroke at progress u in [0..1].
 */
export function evaluateStrokeAt(
  points: { x: number; y: number; dx: number; dy: number; t: number; curvature?: number }[],
  u: number
): { x: number; y: number; dx: number; dy: number; curvature: number } {
  if (points.length === 0) {
    return { x: 0, y: 0, dx: 1, dy: 0, curvature: 0 };
  }
  if (points.length === 1 || u <= 0) {
    const p = points[0];
    return { x: p.x, y: p.y, dx: p.dx, dy: p.dy, curvature: p.curvature ?? 0 };
  }
  if (u >= 1) {
    const p = points[points.length - 1];
    return { x: p.x, y: p.y, dx: p.dx, dy: p.dy, curvature: p.curvature ?? 0 };
  }
  const scaled = u * (points.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = points[idx];
  const b = points[Math.min(points.length - 1, idx + 1)];
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    dx: a.dx + (b.dx - a.dx) * frac,
    dy: a.dy + (b.dy - a.dy) * frac,
    curvature: (a.curvature ?? 0) + ((b.curvature ?? 0) - (a.curvature ?? 0)) * frac,
  };
}
