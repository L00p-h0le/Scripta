import { sampleSvgPath } from './pathSampler';
import { computeStrokeCurvatures } from './penKinematics';
import {
  FONT_OPTIONS,
  FontId,
  FontOption,
  GlyphDefinition,
  RenderedStroke,
  SampledStroke,
  WRITING_STYLES,
  WritingStyleId,
  WritingStyleOption,
} from './types';

/**
 * Normalized vertical metrics:
 * - CAP_TOP: 0.14
 * - X_TOP: 0.42
 * - BASELINE: 0.76
 * - DESC_BOTTOM: 1.00
 *
 * Clean, modern humanist cursive-print hybrid proportions designed specifically
 * for fluid single-nib pen writing.
 */
export const GLYPH_BASELINE = 0.76;

const RAW_GLYPHS: Record<string, GlyphDefinition> = {
  // Lowercase a-z
  a: {
    width: 0.56,
    strokes: [
      'M 0.45 0.47 C 0.41 0.41 0.25 0.40 0.16 0.46 C 0.06 0.54 0.07 0.71 0.18 0.76 C 0.29 0.80 0.43 0.70 0.46 0.46 C 0.46 0.58 0.45 0.70 0.48 0.75 C 0.50 0.77 0.53 0.76 0.55 0.74',
    ],
  },
  b: {
    width: 0.56,
    strokes: [
      'M 0.13 0.14 C 0.12 0.36 0.11 0.58 0.12 0.76 C 0.13 0.60 0.16 0.46 0.28 0.43 C 0.43 0.40 0.52 0.51 0.50 0.64 C 0.48 0.75 0.34 0.79 0.14 0.74',
    ],
  },
  c: {
    width: 0.48,
    strokes: [
      'M 0.45 0.47 C 0.39 0.41 0.24 0.40 0.15 0.48 C 0.06 0.57 0.07 0.71 0.19 0.76 C 0.30 0.80 0.42 0.75 0.47 0.70',
    ],
  },
  d: {
    width: 0.58,
    strokes: [
      'M 0.47 0.47 C 0.42 0.41 0.25 0.40 0.16 0.47 C 0.06 0.55 0.07 0.71 0.18 0.76 C 0.30 0.80 0.44 0.69 0.47 0.46 C 0.48 0.34 0.49 0.22 0.49 0.14 C 0.48 0.36 0.47 0.62 0.49 0.74 C 0.51 0.77 0.54 0.76 0.56 0.74',
    ],
  },
  e: {
    width: 0.52,
    strokes: [
      'M 0.11 0.59 C 0.25 0.59 0.44 0.57 0.46 0.50 C 0.48 0.43 0.36 0.40 0.25 0.42 C 0.12 0.45 0.07 0.60 0.13 0.71 C 0.19 0.79 0.37 0.78 0.48 0.70',
    ],
  },
  f: {
    width: 0.42,
    strokes: [
      'M 0.42 0.19 C 0.37 0.12 0.24 0.12 0.22 0.24 C 0.20 0.42 0.20 0.59 0.20 0.76',
      'M 0.07 0.44 C 0.19 0.43 0.31 0.43 0.40 0.42',
    ],
  },
  g: {
    width: 0.56,
    strokes: [
      'M 0.46 0.47 C 0.41 0.41 0.25 0.40 0.16 0.47 C 0.06 0.55 0.07 0.70 0.18 0.75 C 0.30 0.79 0.43 0.69 0.47 0.45 C 0.47 0.64 0.46 0.84 0.44 0.94 C 0.41 1.02 0.24 1.03 0.12 0.95',
    ],
  },
  h: {
    width: 0.56,
    strokes: [
      'M 0.12 0.14 C 0.11 0.36 0.11 0.58 0.11 0.76 C 0.12 0.58 0.18 0.43 0.33 0.42 C 0.46 0.41 0.48 0.54 0.48 0.72 C 0.48 0.76 0.52 0.76 0.55 0.74',
    ],
  },
  i: {
    width: 0.26,
    strokes: [
      'M 0.13 0.43 C 0.13 0.55 0.12 0.67 0.14 0.74 C 0.15 0.77 0.19 0.76 0.22 0.74',
      'M 0.13 0.28 L 0.14 0.29',
    ],
  },
  j: {
    width: 0.32,
    strokes: [
      'M 0.22 0.43 C 0.22 0.62 0.22 0.84 0.19 0.94 C 0.16 1.01 0.08 1.01 0.03 0.95',
      'M 0.22 0.28 L 0.23 0.29',
    ],
  },
  k: {
    width: 0.52,
    strokes: [
      'M 0.12 0.14 C 0.12 0.36 0.11 0.58 0.11 0.76',
      'M 0.45 0.43 C 0.34 0.51 0.23 0.57 0.14 0.60 C 0.26 0.65 0.37 0.71 0.47 0.76',
    ],
  },
  l: {
    width: 0.26,
    strokes: [
      'M 0.13 0.14 C 0.12 0.35 0.12 0.60 0.14 0.73 C 0.15 0.76 0.19 0.76 0.23 0.74',
    ],
  },
  m: {
    width: 0.84,
    strokes: [
      'M 0.10 0.43 C 0.10 0.54 0.10 0.65 0.10 0.76 C 0.11 0.57 0.18 0.42 0.30 0.42 C 0.41 0.42 0.43 0.54 0.43 0.75 C 0.44 0.56 0.51 0.42 0.63 0.42 C 0.74 0.42 0.76 0.54 0.76 0.72 C 0.76 0.76 0.80 0.76 0.83 0.74',
    ],
  },
  n: {
    width: 0.56,
    strokes: [
      'M 0.11 0.43 C 0.11 0.54 0.11 0.65 0.11 0.76 C 0.12 0.57 0.19 0.42 0.33 0.42 C 0.45 0.42 0.47 0.55 0.47 0.72 C 0.47 0.76 0.51 0.76 0.54 0.74',
    ],
  },
  o: {
    width: 0.54,
    strokes: [
      'M 0.36 0.43 C 0.22 0.40 0.08 0.49 0.08 0.62 C 0.08 0.74 0.20 0.79 0.34 0.76 C 0.47 0.73 0.51 0.58 0.46 0.48 C 0.43 0.44 0.39 0.43 0.35 0.43',
    ],
  },
  p: {
    width: 0.56,
    strokes: [
      'M 0.12 0.43 C 0.12 0.63 0.11 0.82 0.11 1.00',
      'M 0.13 0.52 C 0.18 0.43 0.32 0.40 0.43 0.45 C 0.53 0.51 0.52 0.68 0.41 0.75 C 0.31 0.79 0.18 0.77 0.13 0.72',
    ],
  },
  q: {
    width: 0.58,
    strokes: [
      'M 0.47 0.47 C 0.41 0.41 0.24 0.40 0.15 0.47 C 0.06 0.55 0.07 0.70 0.19 0.75 C 0.31 0.79 0.44 0.68 0.47 0.45 C 0.47 0.64 0.47 0.83 0.47 0.99 C 0.50 0.97 0.53 0.95 0.56 0.93',
    ],
  },
  r: {
    width: 0.40,
    strokes: [
      'M 0.12 0.43 C 0.12 0.54 0.11 0.65 0.11 0.76 C 0.12 0.59 0.18 0.46 0.30 0.43 C 0.34 0.42 0.37 0.43 0.39 0.45',
    ],
  },
  s: {
    width: 0.48,
    strokes: [
      'M 0.42 0.47 C 0.37 0.41 0.22 0.40 0.14 0.46 C 0.08 0.51 0.11 0.56 0.26 0.59 C 0.41 0.62 0.45 0.68 0.38 0.74 C 0.31 0.79 0.14 0.78 0.08 0.71',
    ],
  },
  t: {
    width: 0.40,
    strokes: [
      'M 0.21 0.21 C 0.20 0.40 0.19 0.61 0.21 0.72 C 0.22 0.77 0.31 0.77 0.37 0.73',
      'M 0.07 0.44 C 0.18 0.43 0.29 0.43 0.38 0.42',
    ],
  },
  u: {
    width: 0.56,
    strokes: [
      'M 0.11 0.43 C 0.10 0.57 0.10 0.71 0.21 0.76 C 0.33 0.80 0.44 0.68 0.47 0.44 C 0.47 0.56 0.47 0.67 0.48 0.74 C 0.50 0.77 0.53 0.76 0.55 0.74',
    ],
  },
  v: {
    width: 0.52,
    strokes: [
      'M 0.08 0.43 C 0.15 0.55 0.21 0.67 0.26 0.76 C 0.33 0.65 0.40 0.54 0.47 0.43',
    ],
  },
  w: {
    width: 0.78,
    strokes: [
      'M 0.07 0.43 C 0.13 0.56 0.18 0.67 0.23 0.76 C 0.29 0.66 0.34 0.56 0.40 0.47 C 0.45 0.57 0.50 0.67 0.55 0.76 C 0.62 0.65 0.68 0.54 0.73 0.43',
    ],
  },
  x: {
    width: 0.50,
    strokes: [
      'M 0.09 0.43 C 0.21 0.54 0.33 0.65 0.45 0.76',
      'M 0.45 0.43 C 0.33 0.54 0.21 0.65 0.09 0.76',
    ],
  },
  y: {
    width: 0.54,
    strokes: [
      'M 0.10 0.43 C 0.10 0.58 0.13 0.72 0.24 0.75 C 0.35 0.78 0.44 0.64 0.47 0.43 C 0.46 0.62 0.45 0.82 0.42 0.94 C 0.39 1.02 0.22 1.03 0.12 0.95',
    ],
  },
  z: {
    width: 0.50,
    strokes: [
      'M 0.10 0.44 C 0.22 0.43 0.35 0.43 0.46 0.43 C 0.33 0.54 0.21 0.65 0.09 0.76 C 0.22 0.76 0.35 0.76 0.47 0.75',
    ],
  },

  // Uppercase A-Z
  A: {
    width: 0.70,
    strokes: [
      'M 0.08 0.76 C 0.18 0.53 0.27 0.33 0.36 0.14 C 0.45 0.34 0.53 0.54 0.62 0.76',
      'M 0.18 0.54 C 0.31 0.53 0.43 0.53 0.53 0.53',
    ],
  },
  B: {
    width: 0.64,
    strokes: [
      'M 0.13 0.15 C 0.13 0.36 0.12 0.56 0.12 0.76',
      'M 0.13 0.16 C 0.31 0.13 0.51 0.16 0.51 0.29 C 0.51 0.41 0.36 0.44 0.14 0.44 C 0.38 0.44 0.56 0.48 0.56 0.61 C 0.56 0.74 0.36 0.78 0.12 0.76',
    ],
  },
  C: {
    width: 0.64,
    strokes: [
      'M 0.58 0.23 C 0.50 0.13 0.31 0.12 0.19 0.22 C 0.06 0.34 0.06 0.60 0.19 0.71 C 0.31 0.80 0.49 0.77 0.59 0.67',
    ],
  },
  D: {
    width: 0.66,
    strokes: [
      'M 0.13 0.15 C 0.13 0.35 0.12 0.56 0.12 0.76',
      'M 0.13 0.16 C 0.35 0.13 0.58 0.23 0.58 0.45 C 0.58 0.68 0.36 0.78 0.12 0.76',
    ],
  },
  E: {
    width: 0.58,
    strokes: [
      'M 0.51 0.16 C 0.37 0.15 0.24 0.15 0.14 0.16 C 0.13 0.36 0.13 0.56 0.13 0.76 C 0.25 0.76 0.40 0.76 0.53 0.75',
      'M 0.14 0.45 C 0.26 0.44 0.38 0.44 0.46 0.44',
    ],
  },
  F: {
    width: 0.56,
    strokes: [
      'M 0.50 0.16 C 0.37 0.15 0.24 0.15 0.14 0.16 C 0.13 0.36 0.13 0.56 0.13 0.76',
      'M 0.14 0.45 C 0.26 0.44 0.38 0.44 0.45 0.44',
    ],
  },
  G: {
    width: 0.68,
    strokes: [
      'M 0.58 0.23 C 0.50 0.13 0.31 0.12 0.19 0.22 C 0.06 0.34 0.06 0.60 0.19 0.71 C 0.32 0.80 0.52 0.76 0.58 0.64 C 0.59 0.57 0.59 0.52 0.59 0.48 C 0.50 0.48 0.42 0.48 0.36 0.48',
    ],
  },
  H: {
    width: 0.66,
    strokes: [
      'M 0.13 0.15 C 0.13 0.35 0.12 0.56 0.12 0.76',
      'M 0.55 0.15 C 0.55 0.35 0.54 0.56 0.54 0.76',
      'M 0.13 0.45 C 0.27 0.44 0.41 0.44 0.54 0.44',
    ],
  },
  I: {
    width: 0.34,
    strokes: [
      'M 0.17 0.15 C 0.17 0.35 0.16 0.56 0.16 0.76',
      'M 0.07 0.16 C 0.14 0.15 0.21 0.15 0.27 0.16',
      'M 0.07 0.76 C 0.14 0.76 0.21 0.76 0.27 0.76',
    ],
  },
  J: {
    width: 0.52,
    strokes: [
      'M 0.42 0.15 C 0.41 0.37 0.41 0.58 0.37 0.69 C 0.32 0.79 0.14 0.79 0.08 0.68',
      'M 0.26 0.15 C 0.33 0.15 0.42 0.15 0.48 0.15',
    ],
  },
  K: {
    width: 0.64,
    strokes: [
      'M 0.13 0.15 C 0.13 0.35 0.12 0.56 0.12 0.76',
      'M 0.55 0.16 C 0.41 0.29 0.28 0.40 0.14 0.48 C 0.28 0.56 0.43 0.66 0.57 0.76',
    ],
  },
  L: {
    width: 0.56,
    strokes: [
      'M 0.14 0.15 C 0.13 0.36 0.13 0.56 0.13 0.76 C 0.26 0.76 0.40 0.76 0.52 0.75',
    ],
  },
  M: {
    width: 0.84,
    strokes: [
      'M 0.11 0.76 C 0.12 0.55 0.14 0.34 0.15 0.15 C 0.24 0.33 0.34 0.49 0.42 0.63 C 0.51 0.49 0.60 0.33 0.69 0.15 C 0.71 0.35 0.72 0.55 0.74 0.76',
    ],
  },
  N: {
    width: 0.68,
    strokes: [
      'M 0.13 0.76 C 0.13 0.56 0.14 0.35 0.14 0.15 C 0.28 0.36 0.42 0.56 0.56 0.76 C 0.56 0.56 0.57 0.35 0.57 0.15',
    ],
  },
  O: {
    width: 0.68,
    strokes: [
      'M 0.39 0.15 C 0.20 0.13 0.07 0.29 0.08 0.48 C 0.09 0.67 0.23 0.79 0.40 0.76 C 0.57 0.73 0.63 0.54 0.60 0.34 C 0.57 0.20 0.48 0.15 0.38 0.15',
    ],
  },
  P: {
    width: 0.62,
    strokes: [
      'M 0.13 0.15 C 0.13 0.35 0.12 0.56 0.12 0.76',
      'M 0.13 0.16 C 0.33 0.13 0.54 0.17 0.54 0.31 C 0.54 0.45 0.35 0.49 0.13 0.48',
    ],
  },
  Q: {
    width: 0.70,
    strokes: [
      'M 0.39 0.15 C 0.20 0.13 0.07 0.29 0.08 0.48 C 0.09 0.67 0.23 0.79 0.40 0.76 C 0.57 0.73 0.63 0.54 0.60 0.34 C 0.57 0.20 0.48 0.15 0.38 0.15',
      'M 0.40 0.61 C 0.49 0.68 0.57 0.74 0.64 0.80',
    ],
  },
  R: {
    width: 0.64,
    strokes: [
      'M 0.13 0.15 C 0.13 0.35 0.12 0.56 0.12 0.76',
      'M 0.13 0.16 C 0.33 0.13 0.53 0.17 0.53 0.31 C 0.53 0.44 0.34 0.48 0.13 0.47 C 0.29 0.54 0.43 0.65 0.56 0.76',
    ],
  },
  S: {
    width: 0.60,
    strokes: [
      'M 0.51 0.22 C 0.44 0.12 0.23 0.11 0.14 0.21 C 0.07 0.30 0.14 0.39 0.32 0.44 C 0.50 0.49 0.56 0.60 0.48 0.70 C 0.39 0.79 0.18 0.79 0.09 0.68',
    ],
  },
  T: {
    width: 0.62,
    strokes: [
      'M 0.07 0.16 C 0.23 0.15 0.40 0.15 0.56 0.15',
      'M 0.32 0.16 C 0.31 0.36 0.31 0.56 0.31 0.76',
    ],
  },
  U: {
    width: 0.66,
    strokes: [
      'M 0.13 0.15 C 0.12 0.38 0.11 0.63 0.22 0.73 C 0.33 0.80 0.49 0.76 0.54 0.63 C 0.56 0.48 0.56 0.31 0.56 0.15',
    ],
  },
  V: {
    width: 0.66,
    strokes: [
      'M 0.09 0.15 C 0.18 0.36 0.26 0.57 0.34 0.76 C 0.43 0.56 0.51 0.36 0.59 0.15',
    ],
  },
  W: {
    width: 0.90,
    strokes: [
      'M 0.08 0.15 C 0.14 0.37 0.20 0.57 0.25 0.76 C 0.32 0.58 0.38 0.41 0.45 0.25 C 0.51 0.42 0.57 0.59 0.63 0.76 C 0.70 0.56 0.76 0.36 0.82 0.15',
    ],
  },
  X: {
    width: 0.64,
    strokes: [
      'M 0.10 0.15 C 0.25 0.36 0.40 0.56 0.56 0.76',
      'M 0.56 0.15 C 0.40 0.36 0.25 0.56 0.10 0.76',
    ],
  },
  Y: {
    width: 0.62,
    strokes: [
      'M 0.09 0.15 C 0.17 0.28 0.24 0.39 0.32 0.48 C 0.40 0.38 0.48 0.27 0.55 0.15',
      'M 0.32 0.48 C 0.32 0.58 0.31 0.67 0.31 0.76',
    ],
  },
  Z: {
    width: 0.62,
    strokes: [
      'M 0.11 0.16 C 0.26 0.15 0.41 0.15 0.54 0.16 C 0.39 0.36 0.24 0.56 0.10 0.76 C 0.25 0.76 0.41 0.76 0.56 0.75',
    ],
  },

  // Digits 0-9
  '0': {
    width: 0.58,
    strokes: [
      'M 0.34 0.16 C 0.18 0.15 0.08 0.31 0.09 0.49 C 0.10 0.68 0.22 0.79 0.36 0.76 C 0.50 0.73 0.54 0.53 0.51 0.33 C 0.49 0.21 0.42 0.16 0.33 0.16',
    ],
  },
  '1': {
    width: 0.38,
    strokes: [
      'M 0.11 0.26 C 0.17 0.22 0.22 0.18 0.25 0.15 C 0.25 0.36 0.24 0.56 0.24 0.76',
    ],
  },
  '2': {
    width: 0.56,
    strokes: [
      'M 0.12 0.27 C 0.17 0.14 0.37 0.12 0.46 0.22 C 0.53 0.31 0.44 0.45 0.31 0.56 C 0.22 0.64 0.15 0.70 0.10 0.76 C 0.24 0.76 0.38 0.76 0.51 0.75',
    ],
  },
  '3': {
    width: 0.54,
    strokes: [
      'M 0.13 0.22 C 0.22 0.13 0.42 0.14 0.46 0.25 C 0.49 0.35 0.37 0.43 0.23 0.44 C 0.40 0.44 0.51 0.52 0.48 0.65 C 0.45 0.77 0.24 0.80 0.11 0.71',
    ],
  },
  '4': {
    width: 0.58,
    strokes: [
      'M 0.41 0.15 C 0.30 0.30 0.19 0.43 0.08 0.55 C 0.23 0.55 0.38 0.54 0.53 0.54',
      'M 0.41 0.15 C 0.41 0.36 0.40 0.56 0.40 0.76',
    ],
  },
  '5': {
    width: 0.56,
    strokes: [
      'M 0.47 0.16 C 0.35 0.16 0.24 0.16 0.15 0.17 C 0.14 0.26 0.13 0.35 0.12 0.43 C 0.24 0.39 0.44 0.42 0.48 0.55 C 0.52 0.68 0.38 0.79 0.22 0.77 C 0.16 0.76 0.12 0.73 0.09 0.70',
    ],
  },
  '6': {
    width: 0.56,
    strokes: [
      'M 0.46 0.17 C 0.28 0.18 0.12 0.35 0.10 0.56 C 0.09 0.72 0.23 0.79 0.37 0.76 C 0.50 0.72 0.52 0.55 0.42 0.48 C 0.32 0.41 0.15 0.46 0.11 0.58',
    ],
  },
  '7': {
    width: 0.54,
    strokes: [
      'M 0.10 0.17 C 0.24 0.16 0.37 0.16 0.50 0.16 C 0.40 0.36 0.30 0.56 0.21 0.76',
    ],
  },
  '8': {
    width: 0.56,
    strokes: [
      'M 0.31 0.44 C 0.16 0.39 0.12 0.25 0.21 0.18 C 0.31 0.12 0.45 0.18 0.44 0.29 C 0.43 0.38 0.31 0.43 0.22 0.48 C 0.09 0.55 0.09 0.71 0.23 0.76 C 0.38 0.80 0.51 0.70 0.47 0.56 C 0.44 0.48 0.37 0.45 0.30 0.43',
    ],
  },
  '9': {
    width: 0.56,
    strokes: [
      'M 0.47 0.33 C 0.44 0.18 0.28 0.13 0.17 0.21 C 0.08 0.29 0.10 0.44 0.22 0.48 C 0.33 0.51 0.45 0.43 0.47 0.31 C 0.46 0.49 0.43 0.65 0.38 0.76',
    ],
  },

  // Punctuation & symbols
  '.': {
    width: 0.22,
    strokes: ['M 0.10 0.74 L 0.11 0.75'],
  },
  ',': {
    width: 0.24,
    strokes: ['M 0.12 0.72 C 0.12 0.77 0.10 0.82 0.06 0.86'],
  },
  '!': {
    width: 0.26,
    strokes: [
      'M 0.13 0.16 C 0.13 0.33 0.12 0.48 0.12 0.60',
      'M 0.12 0.74 L 0.13 0.75',
    ],
  },
  '?': {
    width: 0.48,
    strokes: [
      'M 0.10 0.26 C 0.14 0.14 0.35 0.12 0.41 0.23 C 0.45 0.32 0.36 0.41 0.27 0.46 C 0.24 0.49 0.23 0.54 0.23 0.60',
      'M 0.23 0.74 L 0.24 0.75',
    ],
  },
  ':': {
    width: 0.24,
    strokes: ['M 0.12 0.46 L 0.13 0.47', 'M 0.11 0.73 L 0.12 0.74'],
  },
  ';': {
    width: 0.26,
    strokes: [
      'M 0.13 0.46 L 0.14 0.47',
      'M 0.13 0.72 C 0.13 0.77 0.11 0.82 0.07 0.86',
    ],
  },
  "'": {
    width: 0.20,
    strokes: ['M 0.11 0.17 C 0.10 0.23 0.09 0.28 0.07 0.33'],
  },
  '"': {
    width: 0.34,
    strokes: [
      'M 0.11 0.17 C 0.10 0.23 0.09 0.28 0.08 0.32',
      'M 0.24 0.17 C 0.23 0.23 0.22 0.28 0.21 0.32',
    ],
  },
  '-': {
    width: 0.40,
    strokes: ['M 0.08 0.56 C 0.17 0.55 0.25 0.55 0.33 0.55'],
  },
  '—': {
    width: 0.70,
    strokes: ['M 0.06 0.56 C 0.25 0.55 0.45 0.55 0.64 0.55'],
  },
  '_': {
    width: 0.56,
    strokes: ['M 0.06 0.82 C 0.21 0.82 0.36 0.82 0.50 0.82'],
  },
  '(': {
    width: 0.34,
    strokes: ['M 0.27 0.14 C 0.11 0.32 0.10 0.62 0.26 0.84'],
  },
  ')': {
    width: 0.34,
    strokes: ['M 0.09 0.14 C 0.25 0.32 0.26 0.62 0.10 0.84'],
  },
  '[': {
    width: 0.34,
    strokes: ['M 0.26 0.15 L 0.12 0.15 L 0.12 0.83 L 0.26 0.83'],
  },
  ']': {
    width: 0.34,
    strokes: ['M 0.08 0.15 L 0.22 0.15 L 0.22 0.83 L 0.08 0.83'],
  },
  '/': {
    width: 0.44,
    strokes: ['M 0.37 0.14 C 0.27 0.36 0.17 0.58 0.07 0.80'],
  },
  '\\': {
    width: 0.44,
    strokes: ['M 0.08 0.14 C 0.18 0.36 0.28 0.58 0.37 0.80'],
  },
  '+': {
    width: 0.52,
    strokes: [
      'M 0.26 0.34 C 0.26 0.46 0.26 0.58 0.26 0.70',
      'M 0.09 0.52 C 0.20 0.52 0.32 0.52 0.43 0.52',
    ],
  },
  '=': {
    width: 0.52,
    strokes: [
      'M 0.09 0.45 C 0.21 0.45 0.32 0.45 0.43 0.45',
      'M 0.09 0.61 C 0.21 0.61 0.32 0.61 0.43 0.61',
    ],
  },
  '&': {
    width: 0.66,
    strokes: [
      'M 0.58 0.75 C 0.40 0.60 0.18 0.41 0.18 0.26 C 0.18 0.15 0.34 0.13 0.38 0.23 C 0.41 0.32 0.24 0.44 0.14 0.54 C 0.06 0.63 0.12 0.77 0.26 0.76 C 0.40 0.75 0.50 0.61 0.56 0.49',
    ],
  },
  '@': {
    width: 0.76,
    strokes: [
      'M 0.47 0.44 C 0.41 0.37 0.27 0.39 0.24 0.51 C 0.21 0.61 0.31 0.66 0.40 0.61 C 0.45 0.57 0.47 0.50 0.48 0.43 C 0.47 0.54 0.47 0.63 0.54 0.63 C 0.64 0.63 0.68 0.46 0.62 0.32 C 0.54 0.16 0.28 0.14 0.15 0.30 C 0.04 0.46 0.09 0.72 0.29 0.77 C 0.40 0.80 0.51 0.78 0.59 0.73',
    ],
  },
  '#': {
    width: 0.62,
    strokes: [
      'M 0.23 0.20 L 0.16 0.74',
      'M 0.45 0.20 L 0.38 0.74',
      'M 0.08 0.38 L 0.54 0.38',
      'M 0.06 0.56 L 0.51 0.56',
    ],
  },
  '$': {
    width: 0.58,
    strokes: [
      'M 0.48 0.24 C 0.41 0.15 0.22 0.14 0.15 0.23 C 0.09 0.31 0.15 0.39 0.30 0.43 C 0.46 0.47 0.52 0.57 0.45 0.66 C 0.38 0.74 0.19 0.74 0.11 0.65',
      'M 0.30 0.10 L 0.29 0.82',
    ],
  },
  '%': {
    width: 0.70,
    strokes: [
      'M 0.20 0.20 C 0.11 0.20 0.09 0.34 0.18 0.35 C 0.27 0.35 0.29 0.20 0.20 0.20',
      'M 0.58 0.17 L 0.14 0.76',
      'M 0.53 0.58 C 0.44 0.58 0.42 0.72 0.51 0.73 C 0.60 0.73 0.62 0.58 0.53 0.58',
    ],
  },
  '*': {
    width: 0.46,
    strokes: [
      'M 0.23 0.22 L 0.23 0.50',
      'M 0.11 0.29 L 0.35 0.43',
      'M 0.35 0.29 L 0.11 0.43',
    ],
  },
  '~': {
    width: 0.56,
    strokes: [
      'M 0.08 0.54 C 0.16 0.44 0.25 0.46 0.30 0.53 C 0.36 0.60 0.44 0.60 0.50 0.50',
    ],
  },
  '<': {
    width: 0.48,
    strokes: ['M 0.40 0.33 L 0.10 0.52 L 0.40 0.70'],
  },
  '>': {
    width: 0.48,
    strokes: ['M 0.10 0.33 L 0.40 0.52 L 0.10 0.70'],
  },
};

const sampledCache = new Map<string, { width: number; strokes: SampledStroke[] }>();

export function hasStrokeGlyph(char: string): boolean {
  return Object.hasOwn(RAW_GLYPHS, char) || Object.hasOwn(RAW_GLYPHS, char.toLowerCase());
}

function getSampledGlyph(char: string): { width: number; strokes: SampledStroke[] } {
  const cached = sampledCache.get(char);
  if (cached) return cached;

  const def = RAW_GLYPHS[char] ?? RAW_GLYPHS[char.toLowerCase()];
  if (!def) {
    // Graceful subtle dash fallback for unsupported symbols
    const fallback = {
      width: 0.38,
      strokes: [sampleSvgPath('M 0.08 0.56 L 0.30 0.56')],
    };
    sampledCache.set(char, fallback);
    return fallback;
  }

  const sampled = {
    width: def.width,
    strokes: def.strokes.map((d) => sampleSvgPath(d)),
  };
  sampledCache.set(char, sampled);
  return sampled;
}

/**
 * Deterministic lightweight hash for subtle natural organic handwriting variation
 * (never jittery—just 1–1.5% micro-rhythm so repeated letters feel genuinely human).
 */
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function getFontOption(fontId: FontId): FontOption {
  return FONT_OPTIONS.find((f) => f.id === fontId) ?? FONT_OPTIONS[0];
}

export function getWritingStyleOption(styleId: WritingStyleId): WritingStyleOption {
  return WRITING_STYLES.find((s) => s.id === styleId) ?? WRITING_STYLES[0];
}

export function measureGlyphAdvance(
  char: string,
  glyphSize: number,
  fontId: FontId = 'classic'
): number {
  const font = getFontOption(fontId);
  if (char === ' ') return glyphSize * 0.34 * font.widthScale;
  if (char === '\t') return glyphSize * 1.36 * font.widthScale;
  const g = getSampledGlyph(char);
  const isUpper = char >= 'A' && char <= 'Z';
  const capMul = isUpper ? font.capBoost : 1;
  return (g.width * font.widthScale * capMul + font.tracking) * glyphSize;
}

/**
 * Transforms a normalized glyph into paper coordinates applying the chosen
 * handwriting font proportions and writing style dynamics.
 */
export function buildRenderedStrokes(
  char: string,
  originX: number,
  originY: number,
  glyphSize: number,
  charIndex: number,
  fontId: FontId = 'classic',
  writingStyle: WritingStyleId = 'effortless'
): { advance: number; strokes: RenderedStroke[] } {
  if (char === ' ' || char === '\n' || char === '\t') {
    return { advance: measureGlyphAdvance(char, glyphSize, fontId), strokes: [] };
  }

  const font = getFontOption(fontId);
  const style = getWritingStyleOption(writingStyle);
  const sampled = getSampledGlyph(char);
  const isUpper = char >= 'A' && char <= 'Z';
  const capMul = isUpper ? font.capBoost : 1;

  const baseSlant = Math.max(-0.04, font.slant + style.slantOffset);
  const scaleVar = 1 + (seededNoise(charIndex * 3 + 1) - 0.5) * 0.032 * style.varianceScale;
  const yDrift =
    (seededNoise(charIndex * 5 + 2) - 0.5) * glyphSize * 0.02 * style.baselineDrift;
  const tiltVar = (seededNoise(charIndex * 7 + 3) - 0.5) * 0.026 * style.varianceScale;
  const microRot = (seededNoise(charIndex * 11 + 5) - 0.5) * 0.045 * style.varianceScale;
  const cosR = Math.cos(microRot);
  const sinR = Math.sin(microRot);

  const widthMul = font.widthScale * capMul * scaleVar;
  const heightMul = font.heightScale * capMul * scaleVar;
  const effectiveSlant = baseSlant + tiltVar;
  const cxPivot = (sampled.width * widthMul) * 0.5;

  const strokes: RenderedStroke[] = sampled.strokes.map((st) => {
    const rawPts = st.points.map((p) => {
      // Scale X and Y around baseline
      const sx = p.x * widthMul;
      const sy = GLYPH_BASELINE + (p.y - GLYPH_BASELINE) * heightMul;

      // Apply subtle organic rotation for expressive styles
      const rx = cxPivot + (sx - cxPivot) * cosR - (sy - GLYPH_BASELINE) * sinR;
      const ry = GLYPH_BASELINE + (sx - cxPivot) * sinR + (sy - GLYPH_BASELINE) * cosR;

      // Apply font + style italic slant anchored on baseline
      const slantedX = rx + (GLYPH_BASELINE - ry) * effectiveSlant;

      const wx = originX + slantedX * glyphSize;
      const wy = originY + ry * glyphSize + yDrift;

      // Transformed tangent vector for pressure modulation
      const tdx = p.dx * widthMul - p.dy * heightMul * effectiveSlant;
      const tdy = p.dy * heightMul;
      const mag = Math.hypot(tdx, tdy) || 1;
      return {
        x: wx,
        y: wy,
        dx: tdx / mag,
        dy: tdy / mag,
        t: p.t,
      };
    });

    const curvatures = computeStrokeCurvatures(rawPts);
    const pts = rawPts.map((pt, idx) => ({
      ...pt,
      curvature: curvatures[idx] ?? 0,
    }));

    // Compute accurate transformed arc length in pixels
    let transformedLen = 0;
    for (let i = 1; i < pts.length; i++) {
      transformedLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }

    return {
      points: pts,
      length: Math.max(transformedLen, st.length * glyphSize * scaleVar),
      isDot: st.isDot,
    };
  });

  return {
    advance: (sampled.width * font.widthScale * capMul + font.tracking) * glyphSize,
    strokes,
  };
}
