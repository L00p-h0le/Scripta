import { getWritingStyleOption } from './glyphs';
import { drawWetInkSheen, getPenModel } from './inkRenderer';
import { evaluateStrokeAt } from './pathSampler';
import { drawGlyph, lineBaseline, type PaperLayout } from './paper';
import {
  computeCalligraphicVelocity, computeGlideTransition, evaluateHermiteBridge, stepPoisedPenTilt,
  type HermiteBridgeParams,
} from './penKinematics';
import type { PenPose3D } from './pen3d';
import type { Stationery } from '../notes/document';
import type { WrittenCharacter } from './types';

const DRY_MS = 1350;
type Point = { x: number; y: number; dx: number; dy: number };
interface Glide { path: HermiteBridgeParams; elapsed: number; durationMs: number; peakLift: number }

export class WritingPlayback {
  index: number;
  point: Point;
  lift = 0.25;
  tilt = 0;
  speed = 0;
  touching = false;
  private glide: Glide | null = null;
  private stroke = 0;
  private progress = 0;
  private readyToWrite = false;
  private wet: { glyph: WrittenCharacter; since: number }[] = [];

  constructor(public layout: PaperLayout, start = 0) {
    this.index = start;
    const next = layout.glyphs[start];
    this.point = next
      ? { x: next.x, y: lineBaseline(layout, next.line), dx: 1, dy: 0 }
      : { ...layout.cursor, dx: 1, dy: 0 };
  }

  get isWriting() { return this.index < this.layout.glyphs.length; }

  needsFrame(now: number) {
    return this.wet.some((item) => now - item.since < DRY_MS);
  }

  private finish(glyph: WrittenCharacter, now: number) {
    if (glyph.strokes.length) this.wet.push({ glyph, since: now });
    this.index++;
    this.stroke = 0;
    this.progress = 0;
    this.readyToWrite = false;
    if (!this.isWriting) {
      this.point = { ...this.layout.cursor, dx: 1, dy: 0 };
      this.lift = 0.25;
    }
  }

  advance(dt: number, now: number, settings: Stationery, live: boolean, reduced: boolean) {
    this.wet = this.wet.filter((item) => now - item.since < DRY_MS);
    this.touching = false;
    const glyph = this.layout.glyphs[this.index];
    if (!glyph) return;

    const start = this.point;
    const stroke = glyph.strokes[this.stroke];
    const queueDepth = this.layout.glyphs.length - this.index - 1;
    if (!this.readyToWrite && !this.glide) {
      const nextGlyph = this.layout.glyphs[this.index + 1];
      const spaceEnd = glyph.isSpace || glyph.isNewline ? nextGlyph ?? this.layout.cursor : glyph;
      const target = stroke?.points[0] ?? {
        x: spaceEnd.x, y: lineBaseline(this.layout, spaceEnd.line), dx: 1, dy: 0,
      };
      const kind = glyph.isNewline ? 'newline' : glyph.isSpace ? 'space' : this.stroke ? 'intra-char'
        : Math.abs(start.y - target.y) > this.layout.lineHeight * 0.65 ? 'newline' : 'inter-char';
      const transition = computeGlideTransition({ kind, distancePx: Math.hypot(target.x - start.x, target.y - start.y),
        motionSpeed: settings.motionSpeed, queueDepth, isReducedMotion: reduced });
      this.glide = { ...transition, elapsed: 0, path: {
        fromX: start.x, fromY: start.y, fromDx: start.dx, fromDy: start.dy,
        toX: target.x, toY: target.y, toDx: target.dx, toDy: target.dy, arcLiftY: transition.arcLiftY,
      } };
    }

    if (this.glide) {
      const glide = this.glide;
      glide.elapsed += dt;
      const progress = Math.min(1, glide.elapsed / glide.durationMs);
      const next = evaluateHermiteBridge(glide.path, progress);
      this.point = { x: next.x, y: next.y, dx: glide.path.toDx, dy: glide.path.toDy };
      this.lift = next.liftEnvelope * glide.peakLift;
      if (progress === 1) {
        this.glide = null;
        this.readyToWrite = true;
        if (!stroke) this.finish(glyph, now);
      }
    } else {
      const local = stroke.points[Math.min(stroke.points.length - 1, Math.floor(this.progress * stroke.points.length))];
      const velocity = computeCalligraphicVelocity({ motionSpeed: settings.motionSpeed,
        penPaceFactor: getPenModel(glyph.penModel).paceFactor, strokeProgress: this.progress,
        localCurvature: local.curvature, queueDepth, isLiveTyping: live, isReducedMotion: reduced });
      const delta = stroke.isDot ? 9.5 * settings.motionSpeed : velocity / Math.max(10, stroke.length);
      this.progress = Math.min(1, this.progress + dt / 1000 * delta);
      this.point = evaluateStrokeAt(stroke.points, this.progress);
      this.lift = 0;
      this.touching = true;
      if (this.progress === 1) {
        if (this.stroke + 1 === glyph.strokes.length) this.finish(glyph, now);
        else {
          this.stroke++;
          this.progress = 0;
          this.readyToWrite = false;
        }
      }
    }

    this.speed = Math.hypot(this.point.x - start.x, this.point.y - start.y) / (dt / 1000);
    this.tilt = stepPoisedPenTilt({ currentTilt: this.tilt, strokeDx: this.point.dx, strokeDy: this.point.dy,
      lift: this.lift, tiltEnergy: getWritingStyleOption(glyph.writingStyle).tiltEnergy,
      isTouchingPaper: this.touching, dtSec: dt / 1000 });
  }

  paintActive(ctx: CanvasRenderingContext2D, now: number) {
    for (const { glyph, since } of this.wet) {
      const wetness = Math.max(0, 1 - (now - since) / DRY_MS) ** 2;
      for (const stroke of glyph.strokes) {
        drawWetInkSheen(ctx, stroke, glyph.inkId, glyph.nibWeight, wetness, glyph.penModel);
      }
    }
    const glyph = this.layout.glyphs[this.index];
    if (glyph && (this.progress > 0 || this.stroke > 0)) {
      drawGlyph(ctx, glyph, this.layout.size, this.stroke, this.progress);
    }
  }

  activeLines(now: number) {
    const lines = this.wet.filter(({ since }) => now - since < DRY_MS).map(({ glyph }) => glyph.line);
    if (this.isWriting) lines.push(this.layout.glyphs[this.index].line);
    return lines;
  }
}

/** Where the nib is on the paper and how the pen is held above it. */
export function penPose(playback: WritingPlayback, stationery: Stationery): { x: number; y: number; pose: PenPose3D } {
  const { point, lift, tilt } = playback;
  const pen = getPenModel(stationery.penModel);
  return {
    x: point.x,
    y: point.y,
    // The wrist sways the barrel a little with each stroke and raises it between them.
    pose: {
      azimuth: pen.restAzimuthDeg + tilt * 1.8,
      elevation: pen.restElevationDeg + lift * 9 - tilt * 0.6,
      lift: lift * 26,
      scale: 1,
    },
  };
}
