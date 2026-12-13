export type InkId =
  | 'obsidian'
  | 'cobalt'
  | 'pine'
  | 'bordeaux'
  | 'walnut'
  | 'gold';

export interface InkOption {
  id: InkId;
  name: string;
  color: string;
  wetColor: string;
  haloColor: string;
  collarAccent: string;
  sheenColor?: string;
}

export const INK_OPTIONS: InkOption[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    color: '#171A21',
    wetColor: '#090B10',
    haloColor: 'rgba(23, 26, 33, 0.12)',
    collarAccent: '#3B4252',
  },
  {
    id: 'cobalt',
    name: 'Midnight Cobalt',
    color: '#1B3A7A',
    wetColor: '#102452',
    haloColor: 'rgba(27, 58, 122, 0.13)',
    collarAccent: '#2563EB',
  },
  {
    id: 'pine',
    name: 'Archival Pine',
    color: '#1C4538',
    wetColor: '#102B22',
    haloColor: 'rgba(28, 69, 56, 0.13)',
    collarAccent: '#2D6A56',
  },
  {
    id: 'bordeaux',
    name: 'Oxblood',
    color: '#731E2E',
    wetColor: '#4E111D',
    haloColor: 'rgba(115, 30, 46, 0.13)',
    collarAccent: '#9F2B40',
  },
  {
    id: 'walnut',
    name: 'Sepia Walnut',
    color: '#4E3422',
    wetColor: '#311E12',
    haloColor: 'rgba(78, 52, 34, 0.14)',
    collarAccent: '#8C5B38',
  },
  {
    id: 'gold',
    name: 'Burnished Gold',
    color: '#7A5B14',
    wetColor: '#5B420A',
    haloColor: 'rgba(154, 117, 28, 0.16)',
    collarAccent: '#C99B32',
    sheenColor: 'rgba(245, 212, 118, 0.34)',
  },
];

export type NibWeight = 'fine' | 'medium' | 'broad';

export interface NibSpec {
  id: NibWeight;
  label: string;
  baseWidth: number;
  pressureRange: number;
}

export const NIB_SPECS: Record<NibWeight, NibSpec> = {
  fine: {
    id: 'fine',
    label: 'Fine',
    baseWidth: 1.65,
    pressureRange: 0.24,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    baseWidth: 2.25,
    pressureRange: 0.32,
  },
  broad: {
    id: 'broad',
    label: 'Broad',
    baseWidth: 3.05,
    pressureRange: 0.42,
  },
};

export type PenModelId =
  | 'gothic'
  | 'meister'
  | 'quill'
  | 'architect'
  | 'fountain'
  | 'brass';

export type NibGeometry = 'chisel' | 'flex' | 'needle' | 'standard';

export interface PenModelOption {
  id: PenModelId;
  name: string;
  finish: string;
  nibSpecLabel: string;
  nibGeometry: NibGeometry;
  /** Resting barrel angle in degrees (negative = angled up-right from nib tip) */
  restAngleDeg: number;
  /** Chisel angle in radians for broad-edge calligraphy nibs */
  chiselAngleRad?: number;
  /** Minimum-to-maximum width ratio for broad-edge chisel nibs */
  chiselContrast?: number;
  pressureFactor: number;
  widthFactor: number;
  /** Natural calligraphic pace multiplier (0.85 = deliberate, 1.05 = crisp) */
  paceFactor: number;
  /** Acoustic profile for synthesized paper-contact sound */
  soundTimbre: 'chisel' | 'plush' | 'quill' | 'draft' | 'smooth';
  /** Signature demo passage tailored to this instrument */
  demoPassage: string;
}

export const PEN_MODELS: PenModelOption[] = [
  {
    id: 'gothic',
    name: 'Imperial Gothic',
    finish: 'Sterling filigree, garnet finial & 1.8mm chisel nib',
    nibSpecLabel: '1.8mm Broad Chisel',
    nibGeometry: 'chisel',
    restAngleDeg: -45,
    chiselAngleRad: (38 * Math.PI) / 180,
    chiselContrast: 0.64,
    pressureFactor: 1.35,
    widthFactor: 1.24,
    paceFactor: 0.88,
    soundTimbre: 'chisel',
    demoPassage:
      'Patience carves permanence into ink.\nEvery deliberate downstroke carries the quiet architecture of a manuscript.',
  },
  {
    id: 'meister',
    name: 'Sovereign Thick Fountain',
    finish: 'Oversized precious resin & 18k two-tone gold nib',
    nibSpecLabel: 'Oversized 18k Gold',
    nibGeometry: 'flex',
    restAngleDeg: -48,
    pressureFactor: 1.4,
    widthFactor: 1.22,
    paceFactor: 0.94,
    soundTimbre: 'plush',
    demoPassage:
      'Good writing feels unhurried and sure.\nRich ink settles into heavy cotton grain with calm, effortless authority.',
  },
  {
    id: 'quill',
    name: 'Heritage Feather Quill',
    finish: 'Hand-cut goose plume, gold-wire wrap & split nib',
    nibSpecLabel: 'Flexible Cut Plume',
    nibGeometry: 'flex',
    restAngleDeg: -50,
    pressureFactor: 1.55,
    widthFactor: 1.04,
    paceFactor: 0.9,
    soundTimbre: 'quill',
    demoPassage:
      'Dearest friend, the afternoon light falls softly across the desk.\nA poised hand turns fleeting thoughts into lasting lines.',
  },
  {
    id: 'architect',
    name: 'Bauhaus Architectural',
    finish: 'Hexagonal matte brass, knurled grip & 0.35mm needle',
    nibSpecLabel: '0.35mm Technical',
    nibGeometry: 'needle',
    restAngleDeg: -54,
    pressureFactor: 0.14,
    widthFactor: 0.74,
    paceFactor: 1.05,
    soundTimbre: 'draft',
    demoPassage:
      'Proportion is silent clarity.\nClean geometry, measured spacing, and disciplined line weight define the plan.',
  },
  {
    id: 'fountain',
    name: 'Obsidian Studio',
    finish: 'Anodized graphite barrel & brushed rhodium nib',
    nibSpecLabel: 'Medium Rhodium',
    nibGeometry: 'standard',
    restAngleDeg: -47,
    pressureFactor: 1.1,
    widthFactor: 1.0,
    paceFactor: 1.0,
    soundTimbre: 'smooth',
    demoPassage:
      'Clarity begins on an uncluttered page.\nEach curve glides smoothly from the nib, calm and balanced.',
  },
  {
    id: 'brass',
    name: 'Atelier Ivory & Brass',
    finish: 'Pearl urushi lacquer, satin brass & ceramic glide',
    nibSpecLabel: 'Satin Lacquer Nib',
    nibGeometry: 'standard',
    restAngleDeg: -46,
    pressureFactor: 0.85,
    widthFactor: 1.04,
    paceFactor: 1.02,
    soundTimbre: 'smooth',
    demoPassage:
      'Small rituals anchor the creative day.\nSmooth lacquer, warm brass, and a quiet sheet ready for ideas.',
  },
];

export type FontId =
  | 'classic'
  | 'gothic'
  | 'copperplate'
  | 'architect'
  | 'chancery'
  | 'notebook';

export interface FontOption {
  id: FontId;
  name: string;
  note: string;
  slant: number;
  widthScale: number;
  heightScale: number;
  tracking: number;
  capBoost: number;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'classic',
    name: 'Scripta Classic',
    note: 'Balanced humanist hand',
    slant: 0.11,
    widthScale: 1.0,
    heightScale: 1.0,
    tracking: 0.048,
    capBoost: 1.0,
  },
  {
    id: 'gothic',
    name: 'Gothic Textura',
    note: 'Tall, stately upright calligraphy',
    slant: 0.02,
    widthScale: 0.82,
    heightScale: 1.14,
    tracking: 0.036,
    capBoost: 1.12,
  },
  {
    id: 'copperplate',
    name: 'Copperplate',
    note: 'Graceful 52° heritage slant',
    slant: 0.28,
    widthScale: 0.94,
    heightScale: 1.08,
    tracking: 0.034,
    capBoost: 1.1,
  },
  {
    id: 'architect',
    name: 'Studio Draft',
    note: 'Upright architectural clarity',
    slant: 0.01,
    widthScale: 0.91,
    heightScale: 0.97,
    tracking: 0.078,
    capBoost: 1.04,
  },
  {
    id: 'chancery',
    name: 'Italic Chancery',
    note: 'Renaissance calligraphic grace',
    slant: 0.21,
    widthScale: 0.88,
    heightScale: 1.05,
    tracking: 0.036,
    capBoost: 1.06,
  },
  {
    id: 'notebook',
    name: 'Notebook Script',
    note: 'Relaxed open journal hand',
    slant: 0.075,
    widthScale: 1.1,
    heightScale: 0.96,
    tracking: 0.052,
    capBoost: 0.98,
  },
];

export type WritingStyleId = 'effortless' | 'calligraphy' | 'neat' | 'sketch';

export interface WritingStyleOption {
  id: WritingStyleId;
  name: string;
  note: string;
  pressureMultiplier: number;
  varianceScale: number;
  baselineDrift: number;
  taperDepth: number;
  haloAlpha: number;
  slantOffset: number;
  tiltEnergy: number;
}

export const WRITING_STYLES: WritingStyleOption[] = [
  {
    id: 'effortless',
    name: 'Master Poise',
    note: 'Smooth, composed calligraphic hand',
    pressureMultiplier: 1.05,
    varianceScale: 0.75,
    baselineDrift: 0.65,
    taperDepth: 0.3,
    haloAlpha: 0.13,
    slantOffset: 0,
    tiltEnergy: 0.75,
  },
  {
    id: 'calligraphy',
    name: 'Calligraphic Press',
    note: 'Rich downstrokes & crisp hairlines',
    pressureMultiplier: 1.8,
    varianceScale: 0.5,
    baselineDrift: 0.42,
    taperDepth: 0.52,
    haloAlpha: 0.17,
    slantOffset: 0.04,
    tiltEnergy: 0.9,
  },
  {
    id: 'neat',
    name: 'Architectural Neat',
    note: 'Disciplined, uniform drafting line',
    pressureMultiplier: 0.3,
    varianceScale: 0.14,
    baselineDrift: 0.08,
    taperDepth: 0.12,
    haloAlpha: 0.09,
    slantOffset: -0.015,
    tiltEnergy: 0.35,
  },
  {
    id: 'sketch',
    name: 'Expressive Studio',
    note: 'Organic rhythm & lively ink texture',
    pressureMultiplier: 1.25,
    varianceScale: 1.65,
    baselineDrift: 1.4,
    taperDepth: 0.42,
    haloAlpha: 0.15,
    slantOffset: 0.025,
    tiltEnergy: 1.05,
  },
];

export type PaperStyle = 'ruled' | 'calligraphy' | 'grid' | 'parchment' | 'dot' | 'blank';

export interface AtelierPreset {
  id: string;
  name: string;
  subtitle: string;
  penModel: PenModelId;
  fontId: FontId;
  writingStyle: WritingStyleId;
  inkId: InkId;
  nibWeight: NibWeight;
  paperStyle: PaperStyle;
  motionSpeed: number;
}

export const ATELIER_PRESETS: AtelierPreset[] = [
  {
    id: 'scriptorium',
    name: 'Gothic Scriptorium',
    subtitle: 'Broad chisel · Oxblood · Parchment',
    penModel: 'gothic',
    fontId: 'gothic',
    writingStyle: 'calligraphy',
    inkId: 'bordeaux',
    nibWeight: 'broad',
    paperStyle: 'parchment',
    motionSpeed: 0.9,
  },
  {
    id: 'architect-desk',
    name: 'Architect Desk',
    subtitle: 'Needlepoint · Obsidian · Blueprint grid',
    penModel: 'architect',
    fontId: 'architect',
    writingStyle: 'neat',
    inkId: 'obsidian',
    nibWeight: 'fine',
    paperStyle: 'grid',
    motionSpeed: 1.1,
  },
  {
    id: 'quill-letter',
    name: 'Quill & Vellum',
    subtitle: 'Feather plume · Walnut · Calligraphy guide',
    penModel: 'quill',
    fontId: 'copperplate',
    writingStyle: 'calligraphy',
    inkId: 'walnut',
    nibWeight: 'medium',
    paperStyle: 'calligraphy',
    motionSpeed: 0.95,
  },
  {
    id: 'sovereign',
    name: 'Sovereign Fountain',
    subtitle: 'Thick 18k nib · Cobalt · Cotton ruled',
    penModel: 'meister',
    fontId: 'classic',
    writingStyle: 'effortless',
    inkId: 'cobalt',
    nibWeight: 'broad',
    paperStyle: 'ruled',
    motionSpeed: 1.0,
  },
];

export interface StrokePoint {
  x: number;
  y: number;
  dx: number;
  dy: number;
  s: number;
  t: number;
}

export interface SampledStroke {
  points: StrokePoint[];
  length: number;
  isDot?: boolean;
}

export interface GlyphDefinition {
  width: number;
  strokes: string[];
}

export interface RenderedStroke {
  points: { x: number; y: number; dx: number; dy: number; t: number; curvature: number }[];
  length: number;
  isDot?: boolean;
}

export interface WrittenCharacter {
  id: number;
  char: string;
  line: number;
  x: number;
  y: number;
  advance: number;
  inkId: InkId;
  nibWeight: NibWeight;
  penModel: PenModelId;
  fontId: FontId;
  writingStyle: WritingStyleId;
  strokes: RenderedStroke[];
  committedAt?: number;
  isNewline?: boolean;
  isSpace?: boolean;
}
