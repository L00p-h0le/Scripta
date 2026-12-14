import { getInkOption } from './inkRenderer';
import {
  drawPen, drawPenShadow, type Band, type Decor, type Material, type PenModel3D, type PenPose3D, type RGB,
} from './pen3d';
import type { InkId, PenModelId } from './types';

type Point = [number, number];

const material = (base: RGB, metal: number, spec: number, gloss: number, rim: number, extra: Partial<Material> = {}): Material =>
  ({ base, metal, spec, gloss, rim, ...extra });

/** Bands of one material through a list of [distance from tip, radius] points. */
const GIRTH = 1.12;
const lathe = (mat: string, ...points: Point[]): Band[] =>
  points.slice(1).map(([s1, r1], index) => ({ s0: points[index][0], r0: points[index][1] * GIRTH, s1, r1: r1 * GIRTH, mat }));
const ring = (mat: string, s0: number, s1: number, radius: number) => lathe(mat, [s0, radius], [s1, radius]);

const hex = (colour: string): RGB => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) as RGB;
const blend = (from: RGB, to: RGB, amount: number): RGB =>
  [0, 1, 2].map((c) => Math.round(from[c] + (to[c] - from[c]) * amount)) as RGB;

const FIXED: Record<string, Material> = {
  feed: material([27, 25, 27], 0, 0.14, 12, 0.08),
  lacquer: material([19, 20, 25], 0, 0.95, 110, 0.3),
  obsidian: material([17, 19, 30], 0, 0.9, 90, 0.32),
  blackSteel: material([62, 64, 72], 0.75, 0.3, 22, 0.1),
  silver: material([214, 219, 228], 1, 0.5, 60, 0),
  gold: material([228, 186, 98], 1, 0.5, 70, 0),
  rhodium: material([222, 226, 234], 1, 0.5, 70, 0),
  steel: material([196, 202, 212], 1, 0.4, 50, 0),
  chrome: material([232, 236, 242], 1, 0.6, 90, 0),
  brass: material([208, 170, 94], 0.9, 0.3, 26, 0),
  titanium: material([150, 154, 163], 0.7, 0.22, 14, 0.08),
  titaniumPolish: material([198, 202, 210], 1, 0.5, 60, 0),
  ivory: material([240, 233, 218], 0, 0.6, 70, 0.1),
  horn: material([238, 228, 204], 0, 0.35, 30, 0.12),
  garnet: material([150, 16, 44], 0.15, 1.1, 60, 0.35),
  enamelRed: material([208, 42, 32], 0, 0.6, 60, 0.15),
  enamelYellow: material([238, 184, 22], 0, 0.6, 60, 0.15),
  enamelBlue: material([30, 76, 158], 0, 0.6, 60, 0.15),
  graphite: material([47, 50, 57], 0.2, 0.18, 16, 0.1, { facets: 6 }),
  graphiteGrip: material([74, 77, 84], 0.6, 0.25, 18, 0.05),
  glass: material([212, 231, 238], 0.35, 1.2, 90, 0.5),
  jade: material([40, 128, 104], 0, 0.8, 70, 0.2, { stripes: { count: 16, color: [178, 228, 202], soft: 0.3 } }),
  jadeDark: material([24, 92, 76], 0.1, 1, 70, 0.3),
  brushedSteel: material([186, 192, 202], 0.9, 0.25, 18, 0),
};

const materialSets = new Map<InkId, Record<string, Material>>();

/** Every pen material, including the ones tinted by the ink the pen carries. */
export function penMaterials(inkId: InkId) {
  let set = materialSets.get(inkId);
  if (!set) {
    const ink = getInkOption(inkId);
    const accent = hex(ink.collarAccent);
    set = {
      ...FIXED,
      ink: material(blend(hex(ink.color), accent, 0.35), 0, 0.8, 70, 0.25),
      inkWindow: material(blend(accent, [255, 255, 255], 0.12), 0.2, 1, 80, 0.4),
      inkSilk: material(accent, 0, 0.1, 8, 0.05),
      glassInk: material(blend(accent, [228, 238, 244], 0.3), 0.3, 1.2, 90, 0.5),
      glassTint: material(blend(accent, [234, 242, 246], 0.62), 0.35, 1.2, 90, 0.5),
    };
    materialSets.set(inkId, set);
  }
  return set;
}

const zigzag = (s0: number, s1: number, half: number, centre: number, swing: number, flip = false): Point[] => {
  const points: Point[] = [];
  for (let s = s0, index = 0; s <= s1 + 0.01; s += half, index++) {
    points.push([s, centre + ((index % 2 === 0) !== flip ? swing : -swing)]);
  }
  return points;
};

const SILVER_LINE = '#CDD5E1';

const gothic: PenModel3D = {
  length: 275,
  roll: 0,
  nib: {
    outline: [[0, 3], [3, 3.5], [10, 4.8], [18, 6.2], [27, 7], [38, 6.8]],
    crown: [0.25, 3.8], curve: 8.6, mat: 'gold', inlay: { mat: 'steel', from: 9, to: 30, scale: 0.5 },
    slit: 21, breather: 1.3, tuck: 33, wet: 4,
  },
  clip: { top: 252, bottom: 170, width: 3.1, stand: 2, theta: -32, mat: 'silver', shape: 'sword' },
  bands: [
    ...lathe('feed', [3, 1.6], [16, 3], [34, 4.4]),
    ...ring('silver', 34, 37.5, 5.4),
    ...lathe('blackSteel', [37.5, 5.6], [52, 6.3], [78, 7.4]),
    ...ring('silver', 78, 80.4, 8),
    ...ring('ink', 80.4, 84.2, 7.8),
    ...ring('silver', 84.2, 86.8, 8.1),
    ...lathe('obsidian', [86.8, 7.7], [150, 8.2]),
    ...ring('silver', 150, 155.5, 8.9),
    ...lathe('obsidian', [155.5, 8.2], [236, 8], [248, 7.4]),
    ...lathe('silver', [248, 7.6], [254, 8.4], [258, 8.4], [262, 6.6]),
    ...lathe('garnet', [262, 5.4], [267, 4.9], [271, 3.6], [273.5, 1.8], [274.6, 0.4]),
  ],
  decor: [
    { kind: 'helix', s0: 40, s1: 76, count: 12, turns: 0, color: SILVER_LINE, width: 0.5, alpha: 0.28 },
    ...[0, 90, 180, 270].flatMap((centre): Decor[] => [
      { kind: 'path', points: zigzag(92, 146, 9, centre, 30), color: SILVER_LINE, width: 0.85, alpha: 0.82 },
      { kind: 'path', points: zigzag(92, 146, 9, centre, 30, true), color: SILVER_LINE, width: 0.85, alpha: 0.82 },
      { kind: 'path', points: zigzag(160, 232, 9, centre, 30), color: SILVER_LINE, width: 0.85, alpha: 0.82 },
      { kind: 'path', points: zigzag(160, 232, 9, centre, 30, true), color: SILVER_LINE, width: 0.85, alpha: 0.82 },
    ]),
    { kind: 'ring', s: 152.75, color: '#191622', width: 1.1, alpha: 0.8 },
    { kind: 'ring', s: 256, color: '#191622', width: 0.6, alpha: 0.5 },
  ],
};

const meister: PenModel3D = {
  length: 285,
  roll: 0,
  nib: {
    outline: [[0, 0.4], [4, 1.7], [10, 3.8], [18, 5.8], [26, 6.9], [34, 7.1], [40, 6.7]],
    crown: [0.3, 3.7], curve: 8.4, mat: 'gold', inlay: { mat: 'rhodium', from: 9, to: 32, scale: 0.55 },
    slit: 23, breather: 1.4, tuck: 35, wet: 2.8,
  },
  clip: { top: 258, bottom: 176, width: 3.4, stand: 2.2, theta: -32, mat: 'gold', shape: 'taper', ball: 2.3 },
  bands: [
    ...lathe('feed', [2.5, 0.9], [14, 2.6], [36, 4.2]),
    ...lathe('lacquer', [36, 5.6], [44, 6], [70, 7.2], [84, 8.2]),
    ...ring('gold', 84, 86, 8.5),
    ...ring('inkWindow', 86, 92, 8.3),
    ...ring('gold', 92, 94, 8.6),
    ...lathe('lacquer', [94, 8.5], [130, 9.3], [150, 9.5]),
    ...ring('gold', 150, 151.8, 9.9),
    ...ring('lacquer', 151.8, 153.4, 9.7),
    ...ring('gold', 153.4, 158.2, 10.1),
    ...ring('lacquer', 158.2, 159.8, 9.7),
    ...ring('gold', 159.8, 161.6, 9.9),
    ...lathe('lacquer', [161.6, 9.8], [215, 9.8], [245, 9], [262, 7.4]),
    ...ring('gold', 262, 264.2, 7.5),
    ...lathe('lacquer', [264.2, 7.2], [272, 6], [278, 4.3]),
    ...lathe('ivory', [278, 4.3], [282, 2.6], [284.5, 0.6]),
  ],
  decor: [{ kind: 'ring', s: 155.8, color: '#5a3f10', width: 0.5, alpha: 0.4 }],
};

const quill: PenModel3D = {
  length: 330,
  roll: 0,
  nib: {
    outline: [[0, 0.35], [5, 1.3], [12, 2.4], [20, 3.2], [26, 3.5]],
    crown: [0.2, 3], curve: 4.2, mat: 'horn', slit: 14, breather: 0.6, tuck: 17, wet: 9,
  },
  feather: { from: 86, to: 330, sweep: -30, curl: 16, upper: 30, lower: 17, base: [252, 249, 242], tip: [150, 128, 104] },
  bands: [
    ...lathe('feed', [3, 0.7], [16, 2]),
    ...lathe('horn', [17, 2.6], [26, 3.2], [58, 3.6]),
    ...ring('gold', 58, 62, 4.1),
    ...ring('inkSilk', 62, 76, 3.95),
    ...ring('gold', 76, 80, 4.1),
    ...lathe('horn', [80, 3.6], [96, 3.3]),
  ],
  decor: [
    ...[64, 66, 68, 70, 72, 74].map((s): Decor => ({ kind: 'ring', s, color: '#000000', width: 0.4, alpha: 0.22 })),
    { kind: 'ring', s: 60, color: '#5a3f10', width: 0.45, alpha: 0.5 },
    { kind: 'ring', s: 78, color: '#5a3f10', width: 0.45, alpha: 0.5 },
  ],
};

const architect: PenModel3D = {
  length: 268,
  roll: 0,
  cap: { mat: 'steel' },
  clip: { top: 248, bottom: 180, width: 2.6, stand: 1.8, theta: -30, mat: 'steel', shape: 'bar' },
  bands: [
    ...ring('steel', 0, 12, 0.6),
    ...ring('steel', 12, 17, 1.5),
    ...ring('steel', 17, 21, 2.4),
    ...lathe('steel', [21, 2.5], [42, 5.6]),
    ...ring('graphiteGrip', 42, 92, 5.9),
    ...ring('enamelRed', 92, 96, 6.25),
    ...ring('steel', 96, 97, 6.05),
    ...ring('enamelYellow', 97, 100, 6.25),
    ...ring('steel', 100, 101, 6.05),
    ...ring('enamelBlue', 101, 104, 6.25),
    ...ring('graphite', 104, 250, 6.1),
    ...ring('steel', 250, 254, 6.3),
    ...lathe('steel', [254, 4.2], [266, 4.2], [268, 3.7]),
  ],
  decor: [
    { kind: 'helix', s0: 43, s1: 91, count: 18, turns: 1.3, color: '#0e0f14', width: 0.55, alpha: 0.55 },
    { kind: 'helix', s0: 43, s1: 91, count: 18, turns: -1.3, color: '#0e0f14', width: 0.55, alpha: 0.55 },
    { kind: 'patch', s0: 111, s1: 135, t0: -15, t1: 15, color: '#0b0e14', alpha: 0.9 },
    { kind: 'patch', s0: 112.5, s1: 129, t0: -10, t1: 10, color: 'ink' },
    ...Array.from({ length: 11 }, (_, index): Decor => ({
      kind: 'path',
      points: [[144 + index * 6, index % 5 === 0 ? -16 : -9], [144 + index * 6, index % 5 === 0 ? 16 : 9]],
      color: '#E2E8F0', width: 0.5, alpha: 0.6,
    })),
  ],
};

const fountain: PenModel3D = {
  length: 265,
  roll: 0,
  cap: { mat: 'titaniumPolish', inset: { mat: 'ink', scale: 0.55 } },
  nib: {
    outline: [[0, 0.35], [3, 1.3], [8, 2.5], [14, 3.2], [19, 3.3]],
    crown: [0.2, 2.6], curve: 4.8, mat: 'rhodium', slit: 10, breather: 0, tuck: 10, wet: 2.2,
  },
  clip: { top: 258, bottom: 190, width: 4, stand: 1.6, theta: -32, mat: 'titaniumPolish', shape: 'bar' },
  bands: [
    ...lathe('feed', [2.5, 0.8], [10, 2.1]),
    ...lathe('titanium', [11, 2.9], [30, 5.4], [58, 7], [80, 7.6]),
    ...ring('ink', 80, 82.5, 7.65),
    ...ring('titanium', 82.5, 262, 7.6),
    ...lathe('titanium', [262, 7.6], [265, 7.1]),
  ],
  decor: [
    { kind: 'ring', s: 150, color: '#1d2028', width: 0.55, alpha: 0.6 },
    { kind: 'ring', s: 151.2, color: '#ffffff', width: 0.4, alpha: 0.35 },
    { kind: 'ring', s: 262, color: '#1d2028', width: 0.45, alpha: 0.4 },
  ],
};

const BRASS_LINE = '#DBBA68';

const brass: PenModel3D = {
  length: 264,
  roll: 0,
  nib: {
    outline: [[0, 0.4], [4, 1.6], [10, 3.5], [17, 5], [24, 5.8], [31, 5.6]],
    crown: [0.25, 3.3], curve: 7.2, mat: 'gold', slit: 19, breather: 1.25, tuck: 28, wet: 2.6,
  },
  clip: { top: 240, bottom: 168, width: 3.6, stand: 2, theta: -32, mat: 'brass', shape: 'taper' },
  bands: [
    ...lathe('feed', [2.5, 0.8], [12, 2.3], [29, 3.6]),
    ...lathe('lacquer', [29, 4.6], [40, 5.2], [72, 6.6]),
    ...ring('brass', 72, 74.5, 7),
    ...ring('lacquer', 74.5, 76.5, 7.3),
    ...ring('brass', 76.5, 79, 7.6),
    ...ring('lacquer', 79, 81, 7.9),
    ...ring('brass', 81, 84, 8.2),
    ...lathe('ivory', [84, 8], [146, 8.3]),
    ...ring('brass', 146, 148, 8.8),
    ...ring('lacquer', 148, 154, 8.6),
    ...ring('brass', 154, 156, 8.8),
    ...lathe('ivory', [156, 8.6], [236, 8.5]),
    ...ring('brass', 236, 239, 8.9),
    ...ring('lacquer', 239, 242, 8.2),
    ...ring('brass', 242, 245, 7.6),
    ...ring('lacquer', 245, 248, 6.9),
    ...ring('brass', 248, 251, 6.2),
    ...lathe('lacquer', [251, 5.4], [258, 5], [262, 3.4], [264, 1.2]),
  ],
  decor: [
    { kind: 'path', points: Array.from({ length: 25 }, (_, index): Point => [index % 2 ? 153 : 149, -180 + index * 15]), color: BRASS_LINE, width: 0.7, alpha: 0.9 },
    { kind: 'helix', s0: 163, s1: 231, count: 14, turns: 0, color: '#B8963E', width: 0.55, alpha: 0.5 },
    { kind: 'helix', s0: 92, s1: 140, count: 14, turns: 0, color: '#B8963E', width: 0.55, alpha: 0.5 },
  ],
};

const glass: PenModel3D = {
  length: 271,
  roll: 0,
  bands: [
    ...lathe('glassInk', [0, 0.5], [6, 1.6], [14, 3.4], [24, 4.6], [30, 4.2]),
    ...lathe('glass', [30, 4.2], [36, 2.9], [42, 2.7], [50, 3.6], [62, 5.6], [78, 6.4], [92, 5.6], [102, 4.2]),
    ...lathe('glassTint', [102, 4.2], [112, 4.8], [180, 4.6], [236, 3.6]),
    ...lathe('glass', [236, 3.6], [240, 2.6], [244, 3.2]),
    ...lathe('glassInk', [244, 3.2], [250, 6.2], [257, 7], [264, 6], [269, 3.4], [271, 0.8]),
  ],
  decor: [
    { kind: 'helix', s0: 1, s1: 29, count: 7, turns: 0.9, color: 'ink', width: 0.7, alpha: 0.7 },
    { kind: 'helix', s0: 51, s1: 101, count: 6, turns: 0.5, color: '#FFFFFF', width: 0.7, alpha: 0.4 },
    { kind: 'helix', s0: 104, s1: 235, count: 4, turns: 4.5, color: 'inkAccent', width: 1.6, alpha: 0.6, phase: 0.8 },
    { kind: 'helix', s0: 104, s1: 235, count: 4, turns: 4.5, color: '#FFFFFF', width: 1.2, alpha: 0.75 },
    { kind: 'helix', s0: 246, s1: 268, count: 6, turns: 0.6, color: '#FFFFFF', width: 0.6, alpha: 0.4 },
  ],
};

const retro: PenModel3D = {
  length: 277,
  roll: 0,
  nib: {
    outline: [[0, 0.35], [3, 1.2], [7, 2.1], [13, 2.6]],
    crown: [0.2, 2.2], curve: 4.2, mat: 'gold', slit: 8, breather: 0, tuck: 7, wet: 2,
  },
  clip: { top: 256, bottom: 178, width: 3.2, stand: 2, theta: -32, mat: 'gold', shape: 'arrow' },
  bands: [
    ...lathe('feed', [2, 0.7], [8, 1.8]),
    ...lathe('chrome', [8, 2.4], [22, 4.6], [44, 6.4], [62, 7.2]),
    ...ring('gold', 62, 64, 7.5),
    ...lathe('jade', [64, 7.3], [110, 8.2], [150, 8.4]),
    ...ring('chrome', 150, 153, 9),
    ...lathe('brushedSteel', [153, 8.8], [230, 8.6], [252, 7.4], [262, 5.6]),
    ...lathe('jadeDark', [262, 5.4], [270, 3.8], [275, 1.6], [276.6, 0.4]),
  ],
  decor: [
    { kind: 'helix', s0: 156, s1: 250, count: 26, turns: 0, color: '#6f7888', width: 0.4, alpha: 0.28 },
    { kind: 'ring', s: 151.5, color: '#1d2028', width: 0.5, alpha: 0.5 },
  ],
};

const PENS: Record<PenModelId, PenModel3D> = { gothic, meister, quill, architect, fountain, brass, glass, retro };

export const pen3d = (id: PenModelId) => PENS[id] ?? PENS.meister;

export function renderPen(ctx: CanvasRenderingContext2D, id: PenModelId, inkId: InkId, pose: PenPose3D) {
  drawPen(ctx, pen3d(id), penMaterials(inkId), getInkOption(inkId), pose);
}

export function renderPenShadow(ctx: CanvasRenderingContext2D, id: PenModelId, pose: PenPose3D, pixelRatio: number) {
  drawPenShadow(ctx, pen3d(id), pose, pixelRatio);
}
