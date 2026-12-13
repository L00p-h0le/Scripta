import { useMemo } from 'react';
import { X } from 'lucide-react';
import { buildRenderedStrokes } from '../engine/glyphs';
import {
  ATELIER_PRESETS,
  AtelierPreset,
  FONT_OPTIONS,
  FontId,
  NIB_SPECS,
  NibWeight,
  PEN_MODELS,
  PenModelId,
  WRITING_STYLES,
  WritingStyleId,
} from '../engine/types';
import { PenMiniPreview } from './SleekPen';
import { StationeryControls, type StationeryControlsProps } from './StationeryControls';

interface StudioSettingsPanelProps extends StationeryControlsProps {
  penModel: PenModelId;
  onPenModelChange: (model: PenModelId) => void;
  fontId: FontId;
  onFontChange: (font: FontId) => void;
  writingStyle: WritingStyleId;
  onWritingStyleChange: (style: WritingStyleId) => void;
  motionSpeed: number;
  onMotionSpeedChange: (speed: number) => void;
  nibWeight: NibWeight;
  onNibChange: (weight: NibWeight) => void;
  onApplyPreset: (preset: AtelierPreset) => void;
  onClose?: () => void;
}

/**
 * Mini real-engine SVG specimen ("Abc") rendered directly from our vector glyph
 * geometry so each font choice accurately previews its slant and proportion.
 */
function FontVectorSpecimen({
  fontId,
  writingStyle,
  active,
}: {
  fontId: FontId;
  writingStyle: WritingStyleId;
  active: boolean;
}) {
  const paths = useMemo(() => {
    const sample = 'Abc';
    const glyphSize = 18;
    let x = 2;
    const out: string[] = [];
    for (let i = 0; i < sample.length; i++) {
      const built = buildRenderedStrokes(sample[i], x, 2, glyphSize, i + 10, fontId, writingStyle);
      for (const st of built.strokes) {
        if (st.points.length < 2) continue;
        const d = st.points
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ');
        out.push(d);
      }
      x += built.advance;
    }
    return out;
  }, [fontId, writingStyle]);

  return (
    <svg
      width="44"
      height="22"
      viewBox="0 0 46 22"
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={active ? '#14171F' : '#526075'}
          strokeWidth={writingStyle === 'calligraphy' || fontId === 'gothic' ? 1.55 : 1.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function getSpeedLabel(speed: number): string {
  if (speed <= 0.65) return 'Meditative';
  if (speed <= 0.9) return 'Unhurried';
  if (speed <= 1.2) return 'Calligrapher';
  if (speed <= 1.65) return 'Brisk';
  return 'Swift';
}

export function StudioSettingsPanel({
  penModel,
  onPenModelChange,
  fontId,
  onFontChange,
  writingStyle,
  onWritingStyleChange,
  motionSpeed,
  onMotionSpeedChange,
  nibWeight,
  onNibChange,
  inkId,
  paperStyle,
  onInkChange,
  onPaperStyleChange,
  soundEnabled,
  onToggleSound,
  onApplyPreset,
  onClose,
}: StudioSettingsPanelProps) {
  return (
    <aside
      aria-label="Pen and writing settings"
      className="w-full rounded-[10px] border border-[#DCE1EA] bg-[#F8F9FB] text-[#14171F]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E5E9F0] px-5 py-3.5">
        <h2 className="font-display text-[15px] font-medium tracking-[-0.01em] text-[#14171F]">
          Writing Studio
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings panel"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#EAEFF6] hover:text-[#14171F] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="divide-y divide-[#E7EBF2]">
        <StationeryControls inkId={inkId} onInkChange={onInkChange} paperStyle={paperStyle}
          onPaperStyleChange={onPaperStyleChange} soundEnabled={soundEnabled} onToggleSound={onToggleSound} />
        {/* 1. Curated Atelier Pairings */}
        <section className="px-5 py-4">
          <h3 className="mb-2.5 text-[12px] font-semibold text-[#334155]">Atelier Pairings</h3>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Atelier pairings">
            {ATELIER_PRESETS.map((preset) => {
              const isMatched =
                preset.penModel === penModel &&
                preset.fontId === fontId &&
                preset.inkId === inkId &&
                preset.paperStyle === paperStyle;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className={`flex flex-col rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                    isMatched
                      ? 'border-[#14171F]/25 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'border-transparent bg-white/45 hover:bg-white/85'
                  }`}
                >
                  <span className="truncate text-[12px] font-medium text-[#14171F]">
                    {preset.name}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-[10.5px] leading-tight text-[#6E7B8F]">
                    {preset.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Luxury Pen Instruments */}
        <section className="px-5 py-4">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h3 className="text-[12px] font-semibold text-[#334155]">Pen Instrument</h3>
            <span className="text-[11px] text-[#7A869A]">{PEN_MODELS.length} instruments</span>
          </div>
          <div className="space-y-1.5" role="radiogroup" aria-label="Pen instrument">
            {PEN_MODELS.map((pen) => {
              const active = pen.id === penModel;
              return (
                <button
                  key={pen.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onPenModelChange(pen.id)}
                  className={`flex w-full flex-col gap-1.5 rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                    active
                      ? 'border-[#14171F]/25 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'border-transparent bg-transparent hover:bg-white/65'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`truncate text-[13px] font-medium ${
                        active ? 'text-[#14171F]' : 'text-[#475569]'
                      }`}
                    >
                      {pen.name}
                    </span>
                    <PenMiniPreview penModel={pen.id} inkId={inkId} />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#7A869A]">
                    <span className="font-medium text-[#526075] whitespace-nowrap">
                      {pen.nibSpecLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{pen.finish}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Calligraphic Pace */}
        <section className="px-5 py-4">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <label htmlFor="motion-speed-slider" className="text-[12px] font-semibold text-[#334155]">
              Writing Pace
            </label>
            <div className="flex items-center gap-1.5 text-[12px] text-[#64748B]">
              <span>{getSpeedLabel(motionSpeed)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-medium text-[#14171F] tabular-nums">
                {motionSpeed.toFixed(1)}×
              </span>
            </div>
          </div>

          <input
            id="motion-speed-slider"
            type="range"
            min={0.5}
            max={2.2}
            step={0.1}
            value={motionSpeed}
            onChange={(e) => onMotionSpeedChange(parseFloat(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#DCE2EC] accent-[#14171F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
          />

          <div className="mt-2 flex items-center justify-between text-[11px] text-[#7A869A] tabular-nums">
            <button
              type="button"
              onClick={() => onMotionSpeedChange(0.6)}
              className="transition-colors hover:text-[#14171F]"
            >
              0.6× Slow
            </button>
            <button
              type="button"
              onClick={() => onMotionSpeedChange(1.0)}
              className="transition-colors hover:text-[#14171F]"
            >
              1.0× Poised
            </button>
            <button
              type="button"
              onClick={() => onMotionSpeedChange(1.7)}
              className="transition-colors hover:text-[#14171F]"
            >
              1.7× Brisk
            </button>
          </div>
        </section>

        {/* 4. Handwriting Font */}
        <section className="px-5 py-4">
          <h3 className="mb-2.5 text-[12px] font-semibold text-[#334155]">Handwriting Script</h3>
          <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Handwriting font">
            {FONT_OPTIONS.map((font) => {
              const active = font.id === fontId;
              return (
                <button
                  key={font.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onFontChange(font.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                    active
                      ? 'border-[#14171F]/25 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'border-transparent bg-transparent hover:bg-white/65'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`truncate text-[13px] font-medium ${
                        active ? 'text-[#14171F]' : 'text-[#475569]'
                      }`}
                    >
                      {font.name}
                    </div>
                    <div className="truncate text-[11px] text-[#7A869A]">{font.note}</div>
                  </div>
                  <FontVectorSpecimen
                    fontId={font.id}
                    writingStyle={writingStyle}
                    active={active}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Writing Style */}
        <section className="px-5 py-4">
          <h3 className="mb-2.5 text-[12px] font-semibold text-[#334155]">Hand Cadence</h3>
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Writing style">
            {WRITING_STYLES.map((st) => {
              const active = st.id === writingStyle;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onWritingStyleChange(st.id)}
                  className={`flex flex-col rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                    active
                      ? 'border-[#14171F]/25 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'border-transparent bg-transparent hover:bg-white/65'
                  }`}
                >
                  <span
                    className={`text-[12px] font-medium leading-snug ${
                      active ? 'text-[#14171F]' : 'text-[#475569]'
                    }`}
                  >
                    {st.name}
                  </span>
                  <span className="mt-0.5 text-[11px] leading-tight text-[#7A869A]">
                    {st.note}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6. Nib Weight */}
        <section className="px-5 py-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[12px] font-semibold text-[#334155]">Nib Weight</h3>
          </div>
          <div
            className="grid grid-cols-3 rounded-lg border border-[#D8DEE8] bg-[#EAEFF5] p-0.5"
            role="group"
            aria-label="Pen nib weight"
          >
            {(Object.keys(NIB_SPECS) as NibWeight[]).map((weight) => {
              const active = nibWeight === weight;
              return (
                <button
                  key={weight}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onNibChange(weight)}
                  className={`rounded-md py-1.5 text-[12px] font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                    active
                      ? 'bg-white text-[#14171F] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-[#5A677B] hover:text-[#14171F]'
                  }`}
                >
                  {NIB_SPECS[weight].label}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
}
