import type { FontId, InkId, NibWeight, PaperStyle, PenModelId, WritingStyleId } from './types';

export type NotebookThemeId =
  | 'modern'
  | 'gothic'
  | 'renaissance'
  | 'bohemian'
  | 'bauhaus'
  | 'retro'
  | 'deco'
  | 'zen';

/** A pen, hand, ink and ruling that suit a theme. Applied only when the writer asks for it. */
export interface StationerySet {
  penModel: PenModelId;
  fontId: FontId;
  writingStyle: WritingStyleId;
  inkId: InkId;
  nibWeight: NibWeight;
  paperStyle: PaperStyle;
  motionSpeed: number;
}

export type PaperTexture = 'none' | 'speckle' | 'fiber' | 'laid' | 'weave' | 'halftone';

export interface NotebookTheme {
  id: NotebookThemeId;
  name: string;
  note: string;
  paper: string;
  /** "r, g, b" of the tone that deepens toward the sheet edges, or null for flat paper. */
  edge: string | null;
  texture: PaperTexture;
  /** "r, g, b" of the texture marks. */
  grain: string;
  rule: string;
  guide: string;
  grid: string;
  marginRule: string;
  dot: string;
  headerRule: string;
  title: { family: string; weight: number; italic?: boolean; size: number; color: string; upper?: boolean; tracking?: number };
  dateColor: string;
  accents: [string, string, string];
  desk: { base: string; glow: string; shade: string };
  sheet: { border: string; radius: number };
  caret: string;
  signature: StationerySet;
}

export const NOTEBOOK_THEMES: NotebookTheme[] = [
  {
    id: 'modern',
    name: 'Modern',
    note: 'Clean white stock, cool grey rules',
    paper: '#FDFDFE',
    edge: null,
    texture: 'none',
    grain: '15, 23, 42',
    rule: '#E3E8F0',
    guide: '#EEF1F6',
    grid: '#E9EDF4',
    marginRule: '#E8DFE4',
    dot: '#CBD3DF',
    headerRule: '#EBEEF4',
    title: { family: 'Georgia, serif', weight: 500, size: 15, color: '#475569' },
    dateColor: '#475569',
    accents: ['#1D4ED8', '#14171F', '#94A3B8'],
    desk: { base: '#eceef2', glow: 'rgba(255, 255, 255, 0.72)', shade: 'rgba(203, 210, 222, 0.35)' },
    sheet: { border: '#E1E5ED', radius: 10 },
    caret: '#1D4ED8',
    signature: {
      penModel: 'fountain', fontId: 'classic', writingStyle: 'effortless', inkId: 'obsidian',
      nibWeight: 'medium', paperStyle: 'ruled', motionSpeed: 1,
    },
  },
  {
    id: 'gothic',
    name: 'Gothic',
    note: 'Aged vellum, rubric red and blackletter',
    paper: '#EFE6D2',
    edge: '92, 70, 40',
    texture: 'speckle',
    grain: '70, 50, 30',
    rule: '#D2C4A6',
    guide: '#DDD0B6',
    grid: '#DACDB2',
    marginRule: '#A5332C',
    dot: '#B6A482',
    headerRule: '#8E1F24',
    title: { family: '"Pirata One", "UnifrakturCook", Georgia, serif', weight: 400, size: 22, color: '#2B1B14' },
    dateColor: '#7A2A22',
    accents: ['#1E1712', '#8E1F24', '#B08A3C'],
    desk: { base: '#e3ded5', glow: 'rgba(250, 244, 232, 0.7)', shade: 'rgba(120, 100, 80, 0.24)' },
    sheet: { border: '#C9B994', radius: 3 },
    caret: '#8E1F24',
    signature: {
      penModel: 'gothic', fontId: 'gothic', writingStyle: 'calligraphy', inkId: 'bordeaux',
      nibWeight: 'broad', paperStyle: 'ruled', motionSpeed: 0.9,
    },
  },
  {
    id: 'renaissance',
    name: 'Renaissance',
    note: 'Warm parchment, flourished corners',
    paper: '#F7F1E3',
    edge: '150, 120, 70',
    texture: 'fiber',
    grain: '110, 88, 56',
    rule: '#E2D7BE',
    guide: '#EAE1CC',
    grid: '#E7DDC7',
    marginRule: '#CDB88E',
    dot: '#C8B894',
    headerRule: '#D9CBAA',
    title: { family: '"Cormorant Garamond", Georgia, serif', weight: 600, italic: true, size: 20, color: '#5A4B38' },
    dateColor: '#7B6A4F',
    accents: ['#8A6A2F', '#7C2D2A', '#3F5B4A'],
    desk: { base: '#ede8dc', glow: 'rgba(255, 250, 238, 0.75)', shade: 'rgba(196, 178, 140, 0.3)' },
    sheet: { border: '#DDD0B4', radius: 6 },
    caret: '#7C2D2A',
    signature: {
      penModel: 'quill', fontId: 'chancery', writingStyle: 'calligraphy', inkId: 'walnut',
      nibWeight: 'medium', paperStyle: 'blank', motionSpeed: 0.95,
    },
  },
  {
    id: 'bohemian',
    name: 'Bohemian',
    note: 'Linen cream, terracotta and teal motifs',
    paper: '#FBF3E6',
    edge: '190, 120, 80',
    texture: 'weave',
    grain: '150, 100, 70',
    rule: '#ECDCC8',
    guide: '#F1E4D3',
    grid: '#EFE1CF',
    marginRule: '#DE9A7B',
    dot: '#D7B99A',
    headerRule: '#C8553D',
    title: { family: '"Amatic SC", "Caveat", cursive', weight: 700, size: 26, color: '#7A3E2B', tracking: 1 },
    dateColor: '#2F6F6A',
    accents: ['#C8553D', '#2F7F79', '#E0A526'],
    desk: { base: '#f1e7da', glow: 'rgba(255, 246, 232, 0.8)', shade: 'rgba(214, 160, 120, 0.25)' },
    sheet: { border: '#E6D2BA', radius: 14 },
    caret: '#C8553D',
    signature: {
      penModel: 'glass', fontId: 'notebook', writingStyle: 'sketch', inkId: 'pine',
      nibWeight: 'medium', paperStyle: 'dot', motionSpeed: 1,
    },
  },
  {
    id: 'bauhaus',
    name: 'Bauhaus',
    note: 'Poster stock, primary shapes, hard rules',
    paper: '#F6F2E7',
    edge: null,
    texture: 'speckle',
    grain: '60, 56, 44',
    rule: '#DCD7C9',
    guide: '#E6E1D4',
    grid: '#E2DDCF',
    marginRule: '#D62B1F',
    dot: '#B9B4A6',
    headerRule: '#1A1A1A',
    title: { family: '"Jost", "Century Gothic", sans-serif', weight: 600, size: 14, color: '#1A1A1A', upper: true, tracking: 2.4 },
    dateColor: '#1A1A1A',
    accents: ['#D62B1F', '#1D4E9E', '#F2B90F'],
    desk: { base: '#e9e6de', glow: 'rgba(255, 255, 255, 0.7)', shade: 'rgba(180, 176, 160, 0.3)' },
    sheet: { border: '#CFCABB', radius: 2 },
    caret: '#D62B1F',
    signature: {
      penModel: 'architect', fontId: 'architect', writingStyle: 'neat', inkId: 'obsidian',
      nibWeight: 'fine', paperStyle: 'grid', motionSpeed: 1.1,
    },
  },
  {
    id: 'retro',
    name: 'Retro',
    note: 'Buttery paper, sunset stripes',
    paper: '#FBF0D4',
    edge: '200, 150, 70',
    texture: 'halftone',
    grain: '150, 110, 50',
    rule: '#EDDCB2',
    guide: '#F2E5C2',
    grid: '#EFDFB8',
    marginRule: '#E2703A',
    dot: '#D9BE84',
    headerRule: '#E2703A',
    title: { family: '"Righteous", "Trebuchet MS", sans-serif', weight: 400, size: 17, color: '#B5472A', tracking: 0.4 },
    dateColor: '#2E7A78',
    accents: ['#E2703A', '#F2B134', '#2E8C8A'],
    desk: { base: '#f1e6cc', glow: 'rgba(255, 248, 224, 0.8)', shade: 'rgba(226, 160, 90, 0.22)' },
    sheet: { border: '#E6D3A4', radius: 18 },
    caret: '#E2703A',
    signature: {
      penModel: 'retro', fontId: 'notebook', writingStyle: 'effortless', inkId: 'cobalt',
      nibWeight: 'medium', paperStyle: 'ruled', motionSpeed: 1.2,
    },
  },
  {
    id: 'deco',
    name: 'Art Deco',
    note: 'Ivory laid paper, gold steps and sunbursts',
    paper: '#F8F4EA',
    edge: '160, 140, 90',
    texture: 'laid',
    grain: '120, 100, 60',
    rule: '#E5DDC9',
    guide: '#EDE6D4',
    grid: '#E9E2CF',
    marginRule: '#C7A85A',
    dot: '#C9BC98',
    headerRule: '#B8963E',
    title: { family: '"Poiret One", "Century Gothic", sans-serif', weight: 400, size: 17, color: '#1C1C22', upper: true, tracking: 3 },
    dateColor: '#8A6E24',
    accents: ['#B8963E', '#15161B', '#1F4E4A'],
    desk: { base: '#e8e4da', glow: 'rgba(255, 252, 240, 0.75)', shade: 'rgba(160, 150, 120, 0.28)' },
    sheet: { border: '#CDBF96', radius: 3 },
    caret: '#8A6E24',
    signature: {
      penModel: 'brass', fontId: 'copperplate', writingStyle: 'effortless', inkId: 'gold',
      nibWeight: 'medium', paperStyle: 'ruled', motionSpeed: 1,
    },
  },
  {
    id: 'zen',
    name: 'Zen',
    note: 'Washi fibres, sumi stroke and a red seal',
    paper: '#F7F5EE',
    edge: '150, 150, 130',
    texture: 'fiber',
    grain: '120, 120, 100',
    rule: '#E4E2D7',
    guide: '#ECEAE0',
    grid: '#E8E6DC',
    marginRule: '#CBC8B9',
    dot: '#C9C6B8',
    headerRule: '#DCDACD',
    title: { family: '"Shippori Mincho", "Yu Mincho", Georgia, serif', weight: 500, size: 16, color: '#2A2A28', tracking: 1.2 },
    dateColor: '#8B8A80',
    accents: ['#B3261E', '#2A2A28', '#8A9A7B'],
    desk: { base: '#eae9e2', glow: 'rgba(255, 255, 250, 0.75)', shade: 'rgba(170, 175, 160, 0.28)' },
    sheet: { border: '#DCDACD', radius: 4 },
    caret: '#B3261E',
    signature: {
      penModel: 'meister', fontId: 'classic', writingStyle: 'effortless', inkId: 'obsidian',
      nibWeight: 'medium', paperStyle: 'blank', motionSpeed: 0.9,
    },
  },
];

export const DEFAULT_THEME: NotebookThemeId = 'modern';

export function getNotebookTheme(id: NotebookThemeId | undefined) {
  return NOTEBOOK_THEMES.find((theme) => theme.id === id) ?? NOTEBOOK_THEMES[0];
}

/** CSS font shorthand for a theme's title at its drawn size. */
export function titleFont(theme: NotebookTheme, scale = 1) {
  const { family, weight, italic, size } = theme.title;
  return `${italic ? 'italic ' : ''}${weight} ${Math.round(size * scale * 10) / 10}px ${family}`;
}
