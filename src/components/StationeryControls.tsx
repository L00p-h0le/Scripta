import { Volume2, VolumeX } from 'lucide-react';
import { INK_OPTIONS, type InkId, type PaperStyle } from '../engine/types';

export interface StationeryControlsProps {
  inkId: InkId;
  onInkChange: (id: InkId) => void;
  paperStyle: PaperStyle;
  onPaperStyleChange: (style: PaperStyle) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const PAPER_OPTIONS: { id: PaperStyle; label: string }[] = [
  { id: 'ruled', label: 'Ruled' },
  { id: 'calligraphy', label: 'Guides' },
  { id: 'grid', label: 'Grid' },
  { id: 'parchment', label: 'Parchment' },
  { id: 'dot', label: 'Dot' },
  { id: 'blank', label: 'Blank' },
];

export function StationeryControls({ inkId, onInkChange, paperStyle, onPaperStyleChange, soundEnabled,
  onToggleSound }: StationeryControlsProps) {
  const activeInk = INK_OPTIONS.find((ink) => ink.id === inkId) ?? INK_OPTIONS[0];
  return (
    <section className="space-y-4 px-5 py-4" aria-label="Ink, paper, and pen sound">
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
          <h3 className="font-semibold text-[#334155]">Ink</h3>
          <span className="text-[#526075]">{activeInk.name}</span>
        </div>
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Ink color">
          {INK_OPTIONS.map((ink) => (
            <button key={ink.id} type="button" role="radio" aria-checked={ink.id === inkId}
              aria-label={`${ink.name} ink`} title={ink.name} onClick={() => onInkChange(ink.id)}
              className={`desk-icon-button rounded-full ${ink.id === inkId ? 'ring-1 ring-[#526075]' : ''}`}>
              <span className="h-5 w-5 rounded-full border border-black/15" style={{ backgroundColor: ink.color }} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-xs font-semibold text-[#334155]">Paper</h3>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#D8DEE8] bg-[#E5E8EE] p-0.5"
          role="group" aria-label="Paper stock">
          {PAPER_OPTIONS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={paperStyle === id} onClick={() => onPaperStyleChange(id)}
              className={`desk-text-button py-1.5 text-xs ${paperStyle === id ? 'bg-white shadow-xs' : ''}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <button type="button" aria-pressed={soundEnabled} onClick={onToggleSound} className="desk-button min-h-8 text-xs">
        {soundEnabled ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
        Pen sound
      </button>
    </section>
  );
}
