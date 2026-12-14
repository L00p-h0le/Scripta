/**
 * A small software renderer for pens. A pen is a solid of revolution, so it is described as
 * bands along its axis and projected with perspective onto a 2D canvas. Shading is computed
 * per pose, so highlights slide across the barrel as the pen tilts.
 *
 * Paper space: x right, y down, z up toward the viewer. The nib tip is the origin.
 */

export type Vec3 = [number, number, number];
export type RGB = [number, number, number];

export interface Material {
  base: RGB;
  /** 0 = lacquer, resin or glass; 1 = polished metal. */
  metal: number;
  /** Strength and tightness of the highlight. */
  spec: number;
  gloss: number;
  /** Brightness of the paper's bounce light along the silhouette. */
  rim: number;
  /** Lengthwise stripes in a second colour (striped celluloid). */
  stripes?: { count: number; color: RGB; soft: number };
  /** Flat facets instead of a round section (hexagonal barrels). */
  facets?: number;
}

export interface Band { s0: number; s1: number; r0: number; r1: number; mat: string }

export type Decor =
  | { kind: 'ring'; s: number; color: string; width: number; alpha?: number }
  | { kind: 'helix'; s0: number; s1: number; count: number; turns: number; color: string; width: number; alpha?: number; phase?: number }
  | { kind: 'path'; points: [number, number][]; color: string; width: number; alpha?: number }
  | { kind: 'patch'; s0: number; s1: number; t0: number; t1: number; color: string; alpha?: number };

export interface NibSpec {
  /** [distance from tip, half width], tip first. */
  outline: [number, number][];
  /** Height of the nib's centre line above the axis at the tip and at its base. */
  crown: [number, number];
  /** Radius of the nib's cross-section curve. */
  curve: number;
  mat: string;
  inlay?: { mat: string; from: number; to: number; scale: number };
  /** Where the slit ends; a breather hole of this radius sits there. */
  slit: number;
  breather: number;
  /** Bands that start at or beyond this distance are drawn over the nib. */
  tuck: number;
  /** Length of the nib that is wet with ink. */
  wet: number;
}

export interface ClipSpec {
  top: number;
  bottom: number;
  width: number;
  /** Height above the barrel. */
  stand: number;
  /** Pen angle in degrees; 0 is the side the nib faces. */
  theta: number;
  mat: string;
  shape: 'bar' | 'taper' | 'sword' | 'arrow';
  ball?: number;
}

export interface FeatherSpec {
  from: number;
  to: number;
  /** How far the spine curves sideways and upward by its tip. */
  sweep: number;
  curl: number;
  upper: number;
  lower: number;
  base: RGB;
  tip: RGB;
}

export interface PenModel3D {
  length: number;
  bands: Band[];
  decor: Decor[];
  /** Flat end face, with an optional inset jewel. */
  cap?: { mat: string; inset?: { mat: string; scale: number } };
  nib?: NibSpec;
  clip?: ClipSpec;
  feather?: FeatherSpec;
  /** Rotation about the pen's own axis, in degrees. */
  roll: number;
}

export interface PenPose3D {
  /** Direction of the barrel from the nib in plan view, degrees clockwise from screen-right. */
  azimuth: number;
  /** Angle of the barrel above the paper, in degrees. */
  elevation: number;
  /** Height of the nib above the paper, in pixels. */
  lift: number;
  scale: number;
  roll?: number;
}

export interface PenBounds { minX: number; minY: number; maxX: number; maxY: number }

/** Colours a pen takes from the ink it is carrying. */
export interface PenInk { color: string; wetColor: string; collarAccent: string }

const CAMERA = 1150;
const TAU = Math.PI * 2;
const rad = (deg: number) => (deg * Math.PI) / 180;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const KEY = unit([0.1, -0.75, 0.65]);
const FILL = unit([-0.3, 0.7, 0.5]);
const VIEW: Vec3 = [0, 0, 1];
/** Where a shadow lands, per pixel of height, for a lamp above the far side of the desk. */
const SHADOW: [number, number] = [0.04, 0.27];

/** The directions highlights are measured against. */
interface Lights { key: Vec3; fill: Vec3; view: Vec3 }
const WORLD: Lights = { key: KEY, fill: FILL, view: VIEW };

interface Frame {
  a: Vec3; u: Vec3; v: Vec3; ur: Vec3; vr: Vec3;
  az: number; sinEl: number; cosEl: number; roll: number; lift: number; scale: number;
  /**
   * Lights flattened across the pen's axis. A long glossy barrel shows its lamps as streaks that
   * run its whole length, wherever the lamps sit along it; measuring highlights this way gives that.
   */
  along: Lights;
}

const across = (v: Vec3, axis: Vec3): Vec3 => {
  const d = dot(v, axis);
  return unit([v[0] - axis[0] * d, v[1] - axis[1] * d, v[2] - axis[2] * d]);
};

function frameOf(model: PenModel3D, pose: PenPose3D): Frame {
  const az = rad(pose.azimuth);
  const el = rad(Math.max(4, Math.min(88, pose.elevation)));
  const roll = rad(model.roll + (pose.roll ?? 0));
  const [ca, sa, ce, se] = [Math.cos(az), Math.sin(az), Math.cos(el), Math.sin(el)];
  const a: Vec3 = [ce * ca, ce * sa, se];
  const u: Vec3 = [-se * ca, -se * sa, ce];
  const v: Vec3 = [-sa, ca, 0];
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  return {
    a, u, v, az, roll, sinEl: se, cosEl: ce, lift: pose.lift, scale: pose.scale,
    along: { key: across(KEY, a), fill: across(FILL, a), view: across(VIEW, a) },
    ur: [u[0] * cr + v[0] * sr, u[1] * cr + v[1] * sr, u[2] * cr + v[2] * sr],
    vr: [v[0] * cr - u[0] * sr, v[1] * cr - u[1] * sr, v[2] * cr - u[2] * sr],
  };
}

/** A point fixed to the pen: `s` along the axis, then sideways and upward from the nib's face. */
function world(f: Frame, s: number, lateral: number, up: number): Vec3 {
  return [
    f.a[0] * s + f.vr[0] * lateral + f.ur[0] * up,
    f.a[1] * s + f.vr[1] * lateral + f.ur[1] * up,
    f.a[2] * s + f.vr[2] * lateral + f.ur[2] * up + f.lift,
  ];
}

const surface = (f: Frame, s: number, theta: number, radius: number) =>
  world(f, s, Math.sin(theta) * radius, Math.cos(theta) * radius);

function project(f: Frame, p: Vec3): [number, number] {
  const k = (CAMERA / (CAMERA - p[2])) * f.scale;
  return [p[0] * k, p[1] * k];
}

const depthScale = (f: Frame, s: number) => (CAMERA / (CAMERA - f.lift - s * f.a[2])) * f.scale;

function ringAt(f: Frame, s: number, radius: number) {
  const k = depthScale(f, s);
  return { x: f.a[0] * s * k, y: f.a[1] * s * k, r: radius * k };
}

function radiusAt(model: PenModel3D, s: number) {
  let radius = 0;
  for (const band of model.bands) {
    if (s < band.s0 || s > band.s1) continue;
    const t = band.s1 > band.s0 ? (s - band.s0) / (band.s1 - band.s0) : 0;
    radius = Math.max(radius, band.r0 + (band.r1 - band.r0) * t);
  }
  return radius;
}

/** Colour of a surface with normal `n`; `theta` is the angle around the pen, for stripes. */
export function shade(mat: Material, n: Vec3, theta = 0, lights: Lights = WORLD): RGB {
  let base = mat.base;
  if (mat.stripes) {
    const wave = 0.5 + 0.5 * Math.cos(theta * mat.stripes.count);
    const mix = smooth(0.5 - mat.stripes.soft, 0.5 + mat.stripes.soft, wave);
    const other = mat.stripes.color;
    base = [base[0] + (other[0] - base[0]) * mix, base[1] + (other[1] - base[1]) * mix, base[2] + (other[2] - base[2]) * mix];
  }
  const key = Math.max(0, dot(n, KEY));
  const fill = Math.max(0, dot(n, FILL));
  // What the viewer sees mirrored in the surface.
  const facing = dot(n, lights.view);
  const r: Vec3 = [2 * facing * n[0] - lights.view[0], 2 * facing * n[1] - lights.view[1], 2 * facing * n[2] - lights.view[2]];
  const rk = Math.max(0, dot(r, lights.key));
  const rf = Math.max(0, dot(r, lights.fill));
  // A bright room above, the pale paper below, and a dark line where they meet.
  const room = Math.max(0.08, (r[2] > 0 ? 0.42 + 0.4 * r[2] : 0.55 + 0.3 * -r[2]) - Math.exp(-(r[2] * r[2]) / 0.03) * 0.34);
  const sheen = smooth(0.7, 0.985, rk) + 0.4 * smooth(0.8, 0.98, rf);
  const spark = rk ** mat.gloss + 0.3 * rf ** mat.gloss;
  const env = room + sheen * 0.9;
  const diffuse = 0.4 + 0.52 * key + 0.14 * fill;
  const rim = (1 - Math.max(0, n[2])) ** 3 * mat.rim;
  const out: RGB = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const matte = base[c] * diffuse + 255 * mat.spec * (0.3 * sheen + 0.7 * spark) + 255 * rim * 0.5 +
      (255 - base[c]) * room * mat.spec * 0.06;
    const mirror = base[c] * Math.min(1, env) + (255 - base[c]) * Math.max(0, env - 1) * 0.95 + 255 * spark * mat.spec * 0.5;
    out[c] = Math.max(0, Math.min(255, Math.round(matte + (mirror - matte) * mat.metal)));
  }
  return out;
}

const css = ([r, g, b]: RGB, alpha = 1) => (alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`);

type Stops = [number, string][];

function bandStops(f: Frame, mat: Material, slope: number): Stops {
  const scale = 1 / Math.hypot(1, slope);
  const normal = (phi: number): Vec3 => {
    const [c, s] = [Math.cos(phi), Math.sin(phi)];
    return [
      (f.u[0] * c + f.v[0] * s - f.a[0] * slope) * scale,
      (f.u[1] * c + f.v[1] * s - f.a[1] * slope) * scale,
      (f.u[2] * c + f.v[2] * s - f.a[2] * slope) * scale,
    ];
  };
  const stops: Stops = [];
  if (mat.facets) {
    const span = TAU / mat.facets;
    for (let i = -mat.facets; i <= mat.facets; i++) {
      const centre = i * span + f.roll;
      const from = Math.max(-Math.PI / 2, centre - span / 2);
      const to = Math.min(Math.PI / 2, centre + span / 2);
      if (to - from < 0.02) continue;
      const colour = css(shade(mat, normal(centre), 0, f.along));
      stops.push([(1 + Math.sin(from)) / 2 + 0.0015, colour], [(1 + Math.sin(to)) / 2 - 0.0015, colour]);
    }
    return stops.sort((left, right) => left[0] - right[0]);
  }
  const step = rad(mat.stripes ? Math.min(10, 360 / mat.stripes.count / 5) : 10);
  const angles: number[] = [];
  for (let phi = -Math.PI / 2; phi <= Math.PI / 2 + 1e-6; phi += step) angles.push(phi);
  // Highlights are narrow, so sample closely around where each lamp is mirrored.
  for (const light of [f.along.key, f.along.fill]) {
    const peak = 0.5 * Math.atan2(dot(f.v, light), dot(f.u, light));
    for (const offset of [-12, -8, -4.5, -2, 0, 2, 4.5, 8, 12]) angles.push(peak + rad(offset));
  }
  angles.sort((left, right) => left - right);
  let last = -Infinity;
  for (const phi of angles) {
    if (phi < -Math.PI / 2 || phi > Math.PI / 2 || phi - last < 0.008) continue;
    last = phi;
    stops.push([(1 + Math.sin(phi)) / 2, css(shade(mat, normal(phi), phi - f.roll, f.along))]);
  }
  return stops;
}

function fillBand(ctx: CanvasRenderingContext2D, f: Frame, sA: number, rA: number, sB: number, rB: number, stops: Stops) {
  const A = ringAt(f, sA, rA);
  const B = ringAt(f, sB, rB);
  const gap = Math.hypot(B.x - A.x, B.y - A.y) / f.sinEl;
  const cosine = gap > 1e-4 ? (A.r - B.r) / gap : A.r >= B.r ? 2 : -2;
  ctx.beginPath();
  if (cosine >= 1) ctx.ellipse(A.x, A.y, A.r * f.sinEl, A.r, f.az, 0, TAU);
  else if (cosine <= -1) ctx.ellipse(B.x, B.y, B.r * f.sinEl, B.r, f.az, 0, TAU);
  else {
    // The outline is the far half of one ring, the near half of the other, and their shared tangents.
    const alpha = Math.acos(cosine);
    ctx.ellipse(A.x, A.y, A.r * f.sinEl, A.r, f.az, alpha, TAU - alpha);
    ctx.ellipse(B.x, B.y, B.r * f.sinEl, B.r, f.az, -alpha, alpha);
    ctx.closePath();
  }
  const reach = Math.max(A.r, B.r, 0.01);
  const [mx, my] = [(A.x + B.x) / 2, (A.y + B.y) / 2];
  const gradient = ctx.createLinearGradient(mx - f.v[0] * reach, my - f.v[1] * reach, mx + f.v[0] * reach, my + f.v[1] * reach);
  for (const [offset, colour] of stops) gradient.addColorStop(clamp01(offset), colour);
  ctx.fillStyle = gradient;
  ctx.fill();
}

function drawBand(ctx: CanvasRenderingContext2D, f: Frame, band: Band, mat: Material, cache: Map<string, Stops>) {
  const length = band.s1 - band.s0;
  const slope = length > 0 ? (band.r1 - band.r0) / length : 0;
  const key = `${band.mat}|${slope.toFixed(2)}`;
  let stops = cache.get(key);
  if (!stops) cache.set(key, stops = bandStops(f, mat, slope));
  // A strongly tapered band is split so its shading narrows with it.
  const widest = Math.max(band.r0, band.r1);
  const parts = Math.min(6, Math.max(1, Math.ceil(Math.log(widest / Math.max(0.5, Math.min(band.r0, band.r1))) / Math.log(1.35))));
  for (let i = 0; i < parts; i++) {
    const [t0, t1] = [i / parts, (i + 1) / parts];
    fillBand(ctx, f, band.s0 + length * t0, band.r0 + (band.r1 - band.r0) * t0,
      band.s0 + length * t1, band.r0 + (band.r1 - band.r0) * t1, stops);
  }
}

function tracePath(ctx: CanvasRenderingContext2D, points: [number, number][], closed = true) {
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (closed) ctx.closePath();
}

/** Strokes a line drawn on the pen's surface, skipping the parts that face away. */
function strokeOnSurface(ctx: CanvasRenderingContext2D, f: Frame, model: PenModel3D, points: [number, number][], width: number) {
  ctx.beginPath();
  let drawing = false;
  let middle = 0;
  for (let i = 0; i < points.length; i++) {
    const [s, theta] = points[i];
    middle += s / points.length;
    if (Math.cos(theta + f.roll) < 0.04) { drawing = false; continue; }
    const [x, y] = project(f, surface(f, s, theta, radiusAt(model, s) + 0.12));
    if (drawing) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    drawing = true;
  }
  ctx.lineWidth = Math.max(0.35, width * depthScale(f, middle));
  ctx.stroke();
}

function drawDecor(ctx: CanvasRenderingContext2D, f: Frame, model: PenModel3D, item: Decor, ink: PenInk) {
  const colour = item.color === 'ink' ? ink.color : item.color === 'inkAccent' ? ink.collarAccent : item.color;
  ctx.save();
  ctx.globalAlpha = item.alpha ?? 1;
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (item.kind === 'ring') {
    const ring = ringAt(f, item.s, radiusAt(model, item.s) + 0.1);
    ctx.lineWidth = Math.max(0.35, item.width * depthScale(f, item.s));
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r * f.sinEl, ring.r, f.az, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  } else if (item.kind === 'helix') {
    const steps = Math.max(8, Math.ceil(Math.abs(item.turns) * 28 + (item.s1 - item.s0) / 6));
    for (let j = 0; j < item.count; j++) {
      const points: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        points.push([item.s0 + (item.s1 - item.s0) * t, (item.phase ?? 0) + (j / item.count) * TAU + item.turns * TAU * t]);
      }
      strokeOnSurface(ctx, f, model, points, item.width);
    }
  } else if (item.kind === 'path') {
    const points: [number, number][] = [];
    for (let i = 0; i < item.points.length - 1; i++) {
      const [s0, t0] = item.points[i];
      const [s1, t1] = item.points[i + 1];
      for (let k = 0; k < 6; k++) points.push([s0 + ((s1 - s0) * k) / 6, rad(t0 + ((t1 - t0) * k) / 6)]);
    }
    const final = item.points[item.points.length - 1];
    points.push([final[0], rad(final[1])]);
    strokeOnSurface(ctx, f, model, points, item.width);
  } else if (Math.cos(rad((item.t0 + item.t1) / 2) + f.roll) > 0.1) {
    const outline: [number, number][] = [];
    for (let k = 0; k <= 6; k++) {
      const theta = rad(item.t0 + ((item.t1 - item.t0) * k) / 6);
      outline.push(project(f, surface(f, item.s0, theta, radiusAt(model, item.s0) + 0.1)));
    }
    for (let k = 6; k >= 0; k--) {
      const theta = rad(item.t0 + ((item.t1 - item.t0) * k) / 6);
      outline.push(project(f, surface(f, item.s1, theta, radiusAt(model, item.s1) + 0.1)));
    }
    ctx.beginPath();
    tracePath(ctx, outline);
    ctx.fill();
  }
  ctx.restore();
}

function nibPoint(f: Frame, nib: NibSpec, s: number, y: number) {
  const length = nib.outline[nib.outline.length - 1][0];
  const crown = nib.crown[0] + ((nib.crown[1] - nib.crown[0]) * s) / length;
  const reach = Math.min(Math.abs(y), nib.curve * 0.98);
  return world(f, s, y, crown + Math.sqrt(nib.curve * nib.curve - reach * reach) - nib.curve);
}

/** Outline of the nib sheet, tip to base on one edge and back along the other. */
function nibOutline(f: Frame, nib: NibSpec, widthScale = 1, from = 0, to = Infinity): [number, number][] {
  const edge: [number, number][] = [];
  for (let i = 0; i < nib.outline.length - 1; i++) {
    const [s0, w0] = nib.outline[i];
    const [s1, w1] = nib.outline[i + 1];
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      // Ease between the listed widths so the shoulders read as curves.
      const eased = t * t * (3 - 2 * t);
      edge.push([s0 + (s1 - s0) * t, w0 + (w1 - w0) * (t * 0.5 + eased * 0.5)]);
    }
  }
  edge.push(nib.outline[nib.outline.length - 1]);
  const kept = edge.filter(([s]) => s >= from && s <= to);
  return [
    ...kept.map(([s, w]) => project(f, nibPoint(f, nib, s, w * widthScale))),
    ...kept.reverse().map(([s, w]) => project(f, nibPoint(f, nib, s, -w * widthScale))),
  ];
}

function sheetGradient(ctx: CanvasRenderingContext2D, f: Frame, mat: Material, from: Vec3, to: Vec3, bulge: number, slope: number) {
  const [x0, y0] = project(f, from);
  const [x1, y1] = project(f, to);
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i <= 8; i++) {
    const side = (i / 8) * 2 - 1;
    const lean = side * bulge;
    const up = Math.sqrt(Math.max(0.05, 1 - lean * lean));
    const n = unit([
      f.vr[0] * lean + f.ur[0] * up - f.a[0] * slope,
      f.vr[1] * lean + f.ur[1] * up - f.a[1] * slope,
      f.vr[2] * lean + f.ur[2] * up - f.a[2] * slope,
    ]);
    gradient.addColorStop(i / 8, css(shade(mat, n, 0, f.along)));
  }
  return gradient;
}

function drawNib(ctx: CanvasRenderingContext2D, f: Frame, nib: NibSpec, materials: Record<string, Material>, ink: PenInk) {
  const length = nib.outline[nib.outline.length - 1][0];
  const widest = Math.max(...nib.outline.map(([, w]) => w));
  const at = length * 0.7;
  const slope = (nib.crown[1] - nib.crown[0]) / length;
  const bulge = Math.min(0.9, widest / nib.curve);
  const paint = (mat: Material, scale: number, from = 0, to = Infinity) => {
    ctx.beginPath();
    tracePath(ctx, nibOutline(f, nib, scale, from, to));
    ctx.fillStyle = sheetGradient(ctx, f, mat, nibPoint(f, nib, at, -widest * scale), nibPoint(f, nib, at, widest * scale), bulge * scale, slope);
    ctx.fill();
  };
  paint(materials[nib.mat], 1);
  if (nib.inlay) paint(materials[nib.inlay.mat], nib.inlay.scale, nib.inlay.from, nib.inlay.to);
  const k = depthScale(f, nib.slit);
  ctx.lineCap = 'round';
  // Edge light along the shoulder nearest the lamp.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = Math.max(0.3, 0.45 * k);
  ctx.beginPath();
  const edge = nibOutline(f, nib, 0.94, length * 0.12);
  tracePath(ctx, edge.slice(edge.length / 2), false);
  ctx.stroke();
  if (nib.wet > 0) {
    ctx.fillStyle = ink.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    tracePath(ctx, nibOutline(f, nib, 1, 0, nib.wet));
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (nib.slit > 0) {
    ctx.strokeStyle = ink.wetColor;
    ctx.lineWidth = Math.max(0.4, 0.62 * k);
    ctx.beginPath();
    tracePath(ctx, [project(f, nibPoint(f, nib, 0.4, 0)), project(f, nibPoint(f, nib, nib.slit, 0))], false);
    ctx.stroke();
  }
  if (nib.breather > 0) {
    const [x, y] = project(f, nibPoint(f, nib, nib.slit, 0));
    ctx.fillStyle = '#14110d';
    ctx.beginPath();
    ctx.ellipse(x, y, nib.breather * k * Math.max(0.3, f.cosEl), nib.breather * k, f.az, 0, TAU);
    ctx.fill();
  }
}

function clipWidth(clip: ClipSpec, t: number) {
  if (clip.shape === 'taper') return clip.width * (1 - 0.22 * t);
  if (clip.shape === 'sword') return clip.width * (t < 0.1 ? 1.9 : t < 0.14 ? 0.8 : 1.05 * (1 - t) ** 0.7 + 0.12);
  if (clip.shape === 'arrow') return clip.width * (t < 0.74 ? 0.74 : t < 0.8 ? 0.74 + ((t - 0.74) / 0.06) * 1.25 : 2 * ((1 - t) / 0.2) ** 0.85);
  return clip.width;
}

function clipOutline(f: Frame, model: PenModel3D, clip: ClipSpec, stand: number, shift = 0): [number, number][] {
  const theta = rad(clip.theta + shift);
  const [ct, st] = [Math.cos(theta), Math.sin(theta)];
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const s = clip.top + (clip.bottom - clip.top) * t;
    const radius = radiusAt(model, s) + stand * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
    const half = clipWidth(clip, t) / 2;
    left.push(project(f, world(f, s, st * radius + ct * half, ct * radius - st * half)));
    right.push(project(f, world(f, s, st * radius - ct * half, ct * radius + st * half)));
  }
  return [...left, ...right.reverse()];
}

function drawClip(ctx: CanvasRenderingContext2D, f: Frame, model: PenModel3D, clip: ClipSpec, mat: Material) {
  const theta = rad(clip.theta);
  if (Math.cos(theta + f.roll) < -0.15) return;
  ctx.fillStyle = 'rgba(4, 6, 12, 0.34)';
  ctx.beginPath();
  tracePath(ctx, clipOutline(f, model, clip, 0.1, 13));
  ctx.fill();
  const middle = (clip.top + clip.bottom) / 2;
  const radius = radiusAt(model, middle) + clip.stand;
  const [ct, st] = [Math.cos(theta), Math.sin(theta)];
  const half = clip.width / 2;
  const from = project(f, world(f, middle, st * radius + ct * half, ct * radius - st * half));
  const to = project(f, world(f, middle, st * radius - ct * half, ct * radius + st * half));
  const gradient = ctx.createLinearGradient(from[0], from[1], to[0], to[1]);
  for (let i = 0; i <= 6; i++) {
    const lean = ((i / 6) * 2 - 1) * 0.75;
    const out = Math.sqrt(1 - lean * lean);
    const n = unit([
      (f.ur[0] * ct + f.vr[0] * st) * out + (f.vr[0] * ct - f.ur[0] * st) * -lean,
      (f.ur[1] * ct + f.vr[1] * st) * out + (f.vr[1] * ct - f.ur[1] * st) * -lean,
      (f.ur[2] * ct + f.vr[2] * st) * out + (f.vr[2] * ct - f.ur[2] * st) * -lean,
    ]);
    gradient.addColorStop(i / 6, css(shade(mat, n, 0, f.along)));
  }
  ctx.fillStyle = gradient;
  ctx.beginPath();
  tracePath(ctx, clipOutline(f, model, clip, clip.stand));
  ctx.fill();
  if (clip.ball) {
    const s = clip.bottom + 0.5;
    const centre = radiusAt(model, s) + clip.stand * 0.6;
    const [x, y] = project(f, world(f, s, st * centre, ct * centre));
    const size = clip.ball * depthScale(f, s);
    const glow = ctx.createRadialGradient(x - size * 0.35, y - size * 0.4, size * 0.1, x, y, size);
    glow.addColorStop(0, css(shade(mat, unit([KEY[0] * 0.5, KEY[1] * 0.5, 1]))));
    glow.addColorStop(1, css(shade(mat, unit([0.5, 0.5, 0.35]))));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill();
  }
}

function featherShape(f: Frame, feather: FeatherSpec) {
  const spine: Vec3[] = [];
  const upper: Vec3[] = [];
  const lower: Vec3[] = [];
  const notch = (t: number, at: number[]) => Math.min(1, ...at.map((centre) => 0.58 + (0.42 * Math.abs(t - centre)) / 0.02));
  for (let i = 0; i <= 72; i++) {
    const t = i / 72;
    const s = feather.from + (feather.to - feather.from) * t;
    const lateral = feather.sweep * t * t;
    const up = feather.curl * t * t;
    const body = Math.sin(Math.PI * t ** 0.6) ** 0.7;
    const wide = feather.upper * body * notch(t, [0.37, 0.64]);
    const narrow = feather.lower * body * notch(t, [0.5, 0.79]);
    spine.push(world(f, s, lateral, up));
    upper.push(world(f, s + wide * 0.55, lateral + wide, up - wide * 0.1));
    lower.push(world(f, s + narrow * 0.55, lateral - narrow, up - narrow * 0.1));
  }
  return { spine, upper, lower };
}

function drawFeather(ctx: CanvasRenderingContext2D, f: Frame, feather: FeatherSpec) {
  const { spine, upper, lower } = featherShape(f, feather);
  const flat = (points: Vec3[]) => points.map((point) => project(f, point));
  const [sp, up, lo] = [flat(spine), flat(upper), flat(lower)];
  const light = 0.74 + 0.3 * Math.max(0, dot(f.ur, KEY));
  const tone = (colour: RGB, gain: number): RGB =>
    [0, 1, 2].map((c) => Math.min(255, Math.round(colour[c] * light * gain))) as RGB;
  const start = sp[0];
  const end = sp[sp.length - 1];
  for (const [edge, gain] of [[lo, 0.93], [up, 1]] as [[number, number][], number][]) {
    const gradient = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
    gradient.addColorStop(0, css(tone(feather.base, gain)));
    gradient.addColorStop(0.5, css(tone(feather.base, gain * 0.98)));
    gradient.addColorStop(0.82, css(tone([(feather.base[0] + feather.tip[0]) / 2, (feather.base[1] + feather.tip[1]) / 2, (feather.base[2] + feather.tip[2]) / 2], gain)));
    gradient.addColorStop(1, css(tone(feather.tip, gain)));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    tracePath(ctx, [...sp, ...[...edge].reverse()]);
    ctx.fill();
    ctx.strokeStyle = css(feather.tip, 0.26);
    ctx.lineWidth = Math.max(0.3, 0.42 * f.scale);
    ctx.beginPath();
    for (let i = 2; i < sp.length - 1; i++) {
      ctx.moveTo(sp[i][0], sp[i][1]);
      ctx.lineTo(edge[i][0], edge[i][1]);
    }
    ctx.stroke();
    ctx.strokeStyle = css(feather.tip, 0.5);
    ctx.lineWidth = Math.max(0.3, 0.6 * f.scale);
    ctx.beginPath();
    tracePath(ctx, edge, false);
    ctx.stroke();
  }
  // The spine tapers toward the tip.
  ctx.lineCap = 'round';
  for (let i = 0; i < sp.length - 1; i++) {
    const t = i / sp.length;
    ctx.strokeStyle = css(tone([250, 246, 236], 1.05));
    ctx.lineWidth = Math.max(0.5, (3.3 - 2.6 * t) * depthScale(f, feather.from + (feather.to - feather.from) * t));
    ctx.beginPath();
    ctx.moveTo(sp[i][0], sp[i][1]);
    ctx.lineTo(sp[i + 1][0], sp[i + 1][1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120, 104, 80, 0.45)';
  ctx.lineWidth = Math.max(0.3, 0.5 * f.scale);
  ctx.beginPath();
  tracePath(ctx, sp.map(([x, y]) => [x + f.v[0] * 1.1 * f.scale, y + f.v[1] * 1.1 * f.scale] as [number, number]), false);
  ctx.stroke();
}

/** Draws the pen with its nib tip at the origin of the current transform. */
export function drawPen(ctx: CanvasRenderingContext2D, model: PenModel3D, materials: Record<string, Material>, ink: PenInk, pose: PenPose3D) {
  const f = frameOf(model, pose);
  const cache = new Map<string, Stops>();
  const pending = [...model.decor].sort((left, right) => decorEnd(left) - decorEnd(right));
  let nibDrawn = !model.nib;
  let clipDrawn = !model.clip;
  ctx.save();
  for (const band of model.bands) {
    while (pending.length && decorEnd(pending[0]) <= band.s0) drawDecor(ctx, f, model, pending.shift()!, ink);
    if (!nibDrawn && band.s0 >= model.nib!.tuck) {
      drawNib(ctx, f, model.nib!, materials, ink);
      nibDrawn = true;
    }
    if (!clipDrawn && band.s0 >= model.clip!.top) {
      drawClip(ctx, f, model, model.clip!, materials[model.clip!.mat]);
      clipDrawn = true;
    }
    drawBand(ctx, f, band, materials[band.mat], cache);
  }
  for (const item of pending) drawDecor(ctx, f, model, item, ink);
  if (!nibDrawn) drawNib(ctx, f, model.nib!, materials, ink);
  if (!clipDrawn) drawClip(ctx, f, model, model.clip!, materials[model.clip!.mat]);
  if (model.cap) {
    const last = model.bands[model.bands.length - 1];
    const ring = ringAt(f, last.s1, last.r1);
    const face = (scale: number, mat: Material) => {
      const gradient = ctx.createRadialGradient(
        ring.x + KEY[0] * ring.r * 0.4, ring.y + KEY[1] * ring.r * 0.4, 0, ring.x, ring.y, ring.r * scale * 1.1);
      gradient.addColorStop(0, css(shade(mat, unit([f.a[0] + KEY[0] * 0.35, f.a[1] + KEY[1] * 0.35, f.a[2] + 0.2]))));
      gradient.addColorStop(1, css(shade(mat, f.a)));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.r * f.sinEl * scale, ring.r * scale, f.az, 0, TAU);
      ctx.fill();
    };
    face(1, materials[model.cap.mat]);
    if (model.cap.inset) face(model.cap.inset.scale, materials[model.cap.inset.mat]);
  }
  if (model.feather) drawFeather(ctx, f, model.feather);
  ctx.restore();
}

function decorEnd(item: Decor) {
  if (item.kind === 'ring') return item.s;
  if (item.kind === 'path') return Math.max(...item.points.map(([s]) => s));
  return item.s1;
}

/** Outlines of the pen's shadow on the paper, in the pen's own drawing coordinates. */
function shadowShapes(model: PenModel3D, f: Frame): [number, number][][] {
  const fall = (p: Vec3): [number, number] => [(p[0] + SHADOW[0] * p[2]) * f.scale, (p[1] + SHADOW[1] * p[2]) * f.scale];
  const along = unit([f.a[0] + f.a[2] * SHADOW[0], f.a[1] + f.a[2] * SHADOW[1], 0]);
  const across: [number, number] = [-along[1], along[0]];
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  const add = (s: number, radius: number) => {
    const [x, y] = fall([f.a[0] * s, f.a[1] * s, f.a[2] * s + f.lift]);
    const e1 = (f.u[0] + f.u[2] * SHADOW[0]) * across[0] + (f.u[1] + f.u[2] * SHADOW[1]) * across[1];
    const e2 = f.v[0] * across[0] + f.v[1] * across[1];
    const half = radius * Math.hypot(e1, e2) * f.scale;
    left.push([x + across[0] * half, y + across[1] * half]);
    right.push([x - across[0] * half, y - across[1] * half]);
  };
  for (const band of model.bands) {
    add(band.s0, band.r0);
    add(band.s1, band.r1);
  }
  const shapes = [[...left, ...right.reverse()]];
  if (model.feather) {
    const { spine, upper, lower } = featherShape(f, model.feather);
    shapes.push([...upper.map(fall), ...lower.map(fall).reverse()], spine.map(fall));
  }
  return shapes;
}

/**
 * Draws the pen's shadow on the paper around the origin. `pixelRatio` is the number of device
 * pixels per unit of the current transform; canvas shadows ignore the transform, so it is needed
 * to place the blur.
 */
export function drawPenShadow(ctx: CanvasRenderingContext2D, model: PenModel3D, pose: PenPose3D, pixelRatio: number) {
  const f = frameOf(model, pose);
  const shapes = shadowShapes(model, f);
  const body = shapes[0];
  const tip = body[0];
  const far = body[Math.floor(body.length / 2) - 1];
  const FAR = 4000;
  for (const [blur, strength] of [[1.8, 0.16], [10, 0.2]]) {
    ctx.save();
    // Only the blurred shadow of these shapes is wanted, so the shapes themselves are drawn off-canvas.
    ctx.shadowColor = `rgba(15, 23, 42, ${strength})`;
    ctx.shadowBlur = blur * pixelRatio * f.scale;
    ctx.shadowOffsetX = FAR * pixelRatio;
    ctx.translate(-FAR, 0);
    const fade = ctx.createLinearGradient(tip[0], tip[1], far[0], far[1]);
    fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
    fade.addColorStop(0.3, 'rgba(0, 0, 0, 0.72)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
    ctx.fillStyle = fade;
    for (const shape of shapes) {
      ctx.beginPath();
      tracePath(ctx, shape);
      ctx.fill();
    }
    ctx.restore();
  }
  // Where the nib meets the paper the shadow is darkest; it fades as the pen lifts.
  const contact = Math.max(0, 0.34 * (1 - pose.lift / 9));
  if (contact > 0.01) {
    const size = 8 * f.scale;
    ctx.save();
    ctx.translate(tip[0], tip[1]);
    ctx.rotate(Math.atan2(far[1] - tip[1], far[0] - tip[0]));
    ctx.scale(1, 0.42);
    const glow = ctx.createRadialGradient(size * 0.35, 0, 0, size * 0.35, 0, size);
    glow.addColorStop(0, `rgba(11, 17, 32, ${contact})`);
    glow.addColorStop(0.55, `rgba(11, 17, 32, ${contact * 0.3})`);
    glow.addColorStop(1, 'rgba(11, 17, 32, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(size * 0.35, 0, size, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/** A lifted pen is drawn slightly up the page from its shadow, as if seen from the writer's side. */
export const hoverOffset = (pose: PenPose3D): [number, number] => [-pose.lift * 0.06, -pose.lift * 0.22];

/** The box the drawn pen occupies, relative to the nib tip. */
export function penBounds(model: PenModel3D, pose: PenPose3D): PenBounds {
  const f = frameOf(model, pose);
  const box: PenBounds = { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  const grow = (x: number, y: number, hx = 0, hy = 0) => {
    box.minX = Math.min(box.minX, x - hx); box.maxX = Math.max(box.maxX, x + hx);
    box.minY = Math.min(box.minY, y - hy); box.maxY = Math.max(box.maxY, y + hy);
  };
  const [ca, sa] = [Math.cos(f.az), Math.sin(f.az)];
  const ring = (s: number, radius: number) => {
    const { x, y, r } = ringAt(f, s, radius);
    grow(x, y, Math.hypot(r * f.sinEl * ca, r * sa), Math.hypot(r * f.sinEl * sa, r * ca));
  };
  for (const band of model.bands) {
    ring(band.s0, band.r0);
    ring(band.s1, band.r1);
  }
  if (model.nib) for (const [x, y] of nibOutline(f, model.nib)) grow(x, y);
  if (model.clip) for (const [x, y] of clipOutline(f, model, model.clip, model.clip.stand)) grow(x, y);
  if (model.feather) {
    const { upper, lower } = featherShape(f, model.feather);
    for (const point of [...upper, ...lower]) grow(...project(f, point));
  }
  return box;
}

/**
 * Keeps the pen inside the space to the right of the nib. As room runs out the barrel swings
 * round toward the writer and stands more upright; only then does the pen shrink.
 */
export function fitPenPose(model: PenModel3D, rest: PenPose3D, spaceRight: number): PenPose3D {
  const reach = (pose: PenPose3D) => penBounds(model, pose).maxX;
  if (reach(rest) <= spaceRight) return rest;
  const swing = (t: number): PenPose3D => ({
    ...rest,
    azimuth: rest.azimuth + (102 - rest.azimuth) * t,
    elevation: rest.elevation + (Math.max(rest.elevation, 76) - rest.elevation) * t,
  });
  const turned = swing(1);
  const needed = reach(turned);
  if (needed > spaceRight) return { ...turned, scale: Math.max(rest.scale * 0.3, (turned.scale * spaceRight) / needed) };
  let [low, high] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const middle = (low + high) / 2;
    if (reach(swing(middle)) <= spaceRight) high = middle; else low = middle;
  }
  return swing(high);
}
