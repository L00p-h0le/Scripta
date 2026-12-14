import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from 'react';
import { Play, Volume2, VolumeX, X } from 'lucide-react';
import { buildRenderedStrokes } from '../engine/glyphs';
import { getInkOption, getPenModel } from '../engine/inkRenderer';
import { getNotebookTheme, NOTEBOOK_THEMES, type NotebookTheme } from '../engine/themes';
import {
  FONT_OPTIONS, INK_OPTIONS, NIB_SPECS, PEN_MODELS, WRITING_STYLES,
  type FontId, type NibWeight, type PaperStyle, type WritingStyleId,
} from '../engine/types';
import type { Stationery } from '../notes/document';
import { PenPortrait } from './PenLayer';

interface Props {
  id: string;
  anchor: RefObject<HTMLButtonElement | null>;
  stationery: Stationery;
  onChange: (settings: Partial<Stationery>) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onPlayDemo: () => void;
  onOpenChange: (open: boolean) => void;
}

const TABS = [
  { id: 'theme', label: 'Theme' },
  { id: 'pen', label: 'Pen' },
  { id: 'paper', label: 'Ink & Paper' },
  { id: 'hand', label: 'Hand' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const PAPER_OPTIONS: { id: PaperStyle; label: string }[] = [
  { id: 'ruled', label: 'Ruled' },
  { id: 'calligraphy', label: 'Guides' },
  { id: 'grid', label: 'Grid' },
  { id: 'dot', label: 'Dot' },
  { id: 'blank', label: 'Blank' },
];

const paceLabel = (speed: number) =>
  speed <= 0.65 ? 'Meditative' : speed <= 0.9 ? 'Unhurried' : speed <= 1.2 ? 'Calligrapher' : speed <= 1.65 ? 'Brisk' : 'Swift';

/** "Abc" traced with the real glyph engine, so each script previews its own slant and proportion. */
function ScriptSpecimen({ fontId, writingStyle }: { fontId: FontId; writingStyle: WritingStyleId }) {
  const paths = useMemo(() => {
    let x = 2;
    const out: string[] = [];
    for (const [index, char] of [...'Abc'].entries()) {
      const built = buildRenderedStrokes(char, x, 2, 18, index + 10, fontId, writingStyle);
      for (const stroke of built.strokes) {
        if (stroke.points.length > 1) {
          out.push(stroke.points.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '));
        }
      }
      x += built.advance;
    }
    return out;
  }, [fontId, writingStyle]);
  return (
    <svg width="44" height="22" viewBox="0 0 46 22" className="shrink-0 overflow-visible" aria-hidden="true">
      {paths.map((d, index) => (
        <path key={index} d={d} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
          strokeWidth={writingStyle === 'calligraphy' || fontId === 'gothic' ? 1.55 : 1.25} />
      ))}
    </svg>
  );
}

/** A miniature sheet: the theme's paper, rules, accents and title face. */
function ThemeSwatch({ theme }: { theme: NotebookTheme }) {
  const title: CSSProperties = {
    fontFamily: theme.title.family, fontWeight: theme.title.weight, fontStyle: theme.title.italic ? 'italic' : undefined,
    fontSize: Math.min(19, theme.title.size * 0.92), color: theme.title.color,
    letterSpacing: theme.title.tracking ? theme.title.tracking * 0.5 : undefined,
    textTransform: theme.title.upper ? 'uppercase' : undefined,
  };
  return (
    <span className="theme-swatch" style={{ backgroundColor: theme.paper, borderColor: theme.sheet.border,
      borderRadius: Math.min(9, theme.sheet.radius) }}>
      <span className="block truncate leading-none" style={title}>{theme.name}</span>
      <span className="mt-1.5 block h-px" style={{ backgroundColor: theme.headerRule }} />
      <span className="mt-[7px] block h-px" style={{ backgroundColor: theme.rule }} />
      <span className="mt-[7px] block h-px" style={{ backgroundColor: theme.rule }} />
      <span className="absolute right-2 bottom-1.5 flex gap-1">
        {theme.accents.map((accent) => <span key={accent} className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />)}
      </span>
    </span>
  );
}

export function StudioPopover({ id, anchor, stationery, onChange, soundEnabled, onToggleSound, onPlayDemo, onOpenChange }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const notify = useRef(onOpenChange);
  notify.current = onOpenChange;
  const [tab, setTab] = useState<TabId>('theme');
  const { inkId, penModel, fontId, writingStyle, nibWeight, paperStyle, motionSpeed } = stationery;
  const theme = getNotebookTheme(stationery.notebookTheme);
  const ink = getInkOption(inkId);
  const pen = getPenModel(penModel);
  const set = theme.signature;
  const matched = (Object.keys(set) as (keyof typeof set)[]).every((key) => stationery[key] === set[key]);

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    // The popover hangs from the Studio button; it is placed when it opens and when the window resizes.
    const place = () => {
      const rect = anchor.current?.getBoundingClientRect();
      if (!rect) return;
      // Its right edge lines up with the end of the toolbar, which keeps it clear of the writing.
      const edge = anchor.current?.parentElement?.getBoundingClientRect().right ?? rect.right;
      element.style.setProperty('--studio-top', `${Math.max(8, rect.bottom + 8)}px`);
      element.style.setProperty('--studio-right', `${Math.max(8, document.documentElement.clientWidth - edge)}px`);
    };
    const beforeToggle = (event: Event) => { if ((event as ToggleEvent).newState === 'open') place(); };
    const toggled = (event: Event) => notify.current((event as ToggleEvent).newState === 'open');
    element.addEventListener('beforetoggle', beforeToggle);
    element.addEventListener('toggle', toggled);
    window.addEventListener('resize', place);
    return () => {
      element.removeEventListener('beforetoggle', beforeToggle);
      element.removeEventListener('toggle', toggled);
      window.removeEventListener('resize', place);
    };
  }, [anchor]);

  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TABS[(TABS.findIndex((item) => item.id === tab) + step + TABS.length) % TABS.length].id;
    setTab(next);
    event.currentTarget.querySelector<HTMLElement>(`#${id}-tab-${next}`)?.focus();
  }

  return (
    <div ref={panel} id={id} popover="auto" role="dialog" aria-label="Writing Studio" className="studio-popover">
      <div className="flex items-center gap-2 border-b border-[#E5E9F0] py-2.5 pr-2.5 pl-4">
        <h2 className="mr-auto font-display text-[15px] font-medium tracking-[-0.01em]">Writing Studio</h2>
        <button type="button" className="desk-button min-h-7 px-2.5 text-xs" onClick={onPlayDemo}>
          <Play size={13} aria-hidden="true" /> Play demo
        </button>
        <button type="button" className="desk-icon-button h-7 w-7" aria-label="Close Studio"
          onClick={() => panel.current?.hidePopover()}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div role="tablist" aria-label="Studio sections" className="studio-tabs" onKeyDown={moveTab}>
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" id={`${id}-tab-${item.id}`} aria-selected={tab === item.id}
            aria-controls={`${id}-panel`} tabIndex={tab === item.id ? 0 : -1} onClick={() => setTab(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tab}`} className="studio-panel">
        {tab === 'theme' && <>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Notebook theme">
            {NOTEBOOK_THEMES.map((option) => (
              <button key={option.id} type="button" role="radio" aria-checked={option.id === theme.id}
                className="studio-card" onClick={() => onChange({ notebookTheme: option.id })}>
                <ThemeSwatch theme={option} />
                <span className="mt-1.5 block text-[11px] leading-snug text-[#64748B]">{option.note}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#E1E6EE] bg-white/70 px-3 py-2.5">
            <p className="min-w-0 flex-1 text-[11.5px] leading-snug text-[#526075]">
              <span className="block font-semibold text-[#334155]">{theme.name} set</span>
              {getPenModel(set.penModel).name} · {getInkOption(set.inkId).name} · {FONT_OPTIONS.find(({ id: font }) => font === set.fontId)?.name}
            </p>
            <button type="button" className="desk-button min-h-8 text-xs" disabled={matched} onClick={() => onChange(set)}>
              {matched ? 'Matched' : 'Match pen & ink'}
            </button>
          </div>
        </>}

        {tab === 'pen' && <>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pen instrument">
            {PEN_MODELS.map((option) => (
              <button key={option.id} type="button" role="radio" aria-checked={option.id === penModel}
                className="studio-card" onClick={() => onChange({ penModel: option.id })}>
                <span className="flex h-[58px] items-center justify-center rounded-md bg-white">
                  <PenPortrait penModel={option.id} inkId={inkId} />
                </span>
                <span className="mt-1.5 block truncate text-[12.5px] font-medium text-[#14171F]">{option.name}</span>
                <span className="block truncate text-[11px] text-[#64748B]">{option.nibSpecLabel}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11.5px] leading-snug text-[#526075]">
            <span className="font-semibold text-[#334155]">{pen.name}.</span> {pen.finish}.
          </p>
        </>}

        {tab === 'paper' && <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
              <h3 className="font-semibold text-[#334155]">Ink</h3>
              <span className="text-[#526075]">{ink.name}</span>
            </div>
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Ink color">
              {INK_OPTIONS.map((option) => (
                <button key={option.id} type="button" role="radio" aria-checked={option.id === inkId}
                  aria-label={`${option.name} ink`} title={option.name} onClick={() => onChange({ inkId: option.id })}
                  className={`desk-icon-button h-9 w-9 rounded-full ${option.id === inkId ? 'ring-1 ring-[#526075]' : ''}`}>
                  <span className="h-6 w-6 rounded-full border border-black/15" style={{ backgroundColor: option.color }} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-[#334155]">Paper ruling</h3>
            <div className="studio-segments grid-cols-5" role="group" aria-label="Paper stock">
              {PAPER_OPTIONS.map((option) => (
                <button key={option.id} type="button" aria-pressed={paperStyle === option.id}
                  onClick={() => onChange({ paperStyle: option.id })}>{option.label}</button>
              ))}
            </div>
          </div>
          <button type="button" aria-pressed={soundEnabled} onClick={onToggleSound} className="desk-button min-h-8 text-xs">
            {soundEnabled ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
            Pen sound
          </button>
        </div>}

        {tab === 'hand' && <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-[#334155]">Handwriting script</h3>
            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Handwriting font">
              {FONT_OPTIONS.map((option) => (
                <button key={option.id} type="button" role="radio" aria-checked={option.id === fontId}
                  className="studio-card flex items-center justify-between gap-2 py-2" onClick={() => onChange({ fontId: option.id })}>
                  <span className="min-w-0 truncate text-[12px] font-medium">{option.name}</span>
                  <ScriptSpecimen fontId={option.id} writingStyle={writingStyle} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-[#334155]">Hand cadence</h3>
            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Writing style">
              {WRITING_STYLES.map((option) => (
                <button key={option.id} type="button" role="radio" aria-checked={option.id === writingStyle}
                  className="studio-card py-2" onClick={() => onChange({ writingStyle: option.id })}>
                  <span className="block text-[12px] font-medium">{option.name}</span>
                  <span className="mt-0.5 block text-[11px] leading-tight text-[#64748B]">{option.note}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-[#334155]">Nib weight</h3>
            <div className="studio-segments grid-cols-3" role="group" aria-label="Pen nib weight">
              {(Object.keys(NIB_SPECS) as NibWeight[]).map((weight) => (
                <button key={weight} type="button" aria-pressed={nibWeight === weight}
                  onClick={() => onChange({ nibWeight: weight })}>{NIB_SPECS[weight].label}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
              <label htmlFor={`${id}-pace`} className="font-semibold text-[#334155]">Writing pace</label>
              <span className="text-[#526075]">{paceLabel(motionSpeed)} · <span className="font-mono text-[#14171F] tabular-nums">{motionSpeed.toFixed(1)}×</span></span>
            </div>
            <input id={`${id}-pace`} type="range" min={0.5} max={2.2} step={0.1} value={motionSpeed}
              onChange={(event) => onChange({ motionSpeed: parseFloat(event.target.value) })}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#DCE2EC] accent-[#14171F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]" />
          </div>
        </div>}
      </div>
    </div>
  );
}
