import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { hoverOffset, penBounds, type PenPose3D } from '../engine/pen3d';
import { pen3d, renderPen, renderPenShadow } from '../engine/penModels3d';
import type { InkId, PenModelId } from '../engine/types';

export interface PenView { penModel: PenModelId; inkId: InkId; x: number; y: number; pose: PenPose3D }
export interface PenLayerHandle { render: (view: PenView) => void }

/** Each canvas is a square around the nib, large enough for any pen at any pose. */
const BOX = 480;
const ORIGIN = 80;

function prepare(canvas: HTMLCanvasElement, dpr: number) {
  if (canvas.width !== BOX * dpr) canvas.width = canvas.height = BOX * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, ORIGIN * dpr, ORIGIN * dpr);
  return ctx;
}

/**
 * The pen and its shadow, drawn above the sheet. The shadow is clipped to the sheet; the pen is
 * not, so its barrel can reach past the paper's edge. Moving the pen only changes a transform:
 * the canvases are redrawn when the pose, pen or ink changes.
 */
export const PenLayer = forwardRef<PenLayerHandle, { isIdle: boolean }>(function PenLayer({ isIdle }, ref) {
  const shadow = useRef<HTMLCanvasElement>(null);
  const pen = useRef<HTMLCanvasElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const drawn = useRef('');

  useImperativeHandle(ref, () => ({
    render({ penModel, inkId, x, y, pose }) {
      if (!shadow.current || !pen.current || !holder.current) return;
      const [dx, dy] = hoverOffset(pose);
      shadow.current.style.transform = `translate3d(${x - ORIGIN}px, ${y - ORIGIN}px, 0)`;
      holder.current.style.transform = `translate3d(${x - ORIGIN + dx}px, ${y - ORIGIN + dy}px, 0)`;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const key = [penModel, inkId, dpr, pose.azimuth.toFixed(1), pose.elevation.toFixed(1),
        pose.lift.toFixed(1), pose.scale.toFixed(3)].join('|');
      if (key === drawn.current) return;
      drawn.current = key;
      const ground = prepare(shadow.current, dpr);
      if (ground) renderPenShadow(ground, penModel, pose, dpr);
      const ctx = prepare(pen.current, dpr);
      if (ctx) renderPen(ctx, penModel, inkId, pose);
      const box = penBounds(pen3d(penModel), pose);
      pen.current.dataset.penBox = [box.minX, box.minY, box.maxX, box.maxY].map((value) => Math.round(value)).join(',');
    },
  }), []);

  const size = { width: BOX, height: BOX };
  return (
    <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <canvas ref={shadow} className="absolute left-0 top-0 block will-change-transform" style={size} />
      </div>
      <div ref={holder} className="absolute left-0 top-0 will-change-transform">
        <canvas ref={pen} data-pen-art="true" className={`block ${isIdle ? 'pen-idle-motion' : ''}`} style={size} />
      </div>
    </div>
  );
});

/** A still of a pen for the Studio, laid out like a product shot. */
export function PenPortrait({ penModel, inkId, width = 132, height = 56 }: {
  penModel: PenModelId; inkId: InkId; width?: number; height?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    element.width = width * dpr;
    element.height = height * dpr;
    const pose: PenPose3D = { azimuth: -16, elevation: 20, lift: 0, scale: 1, roll: 18 };
    const full = penBounds(pen3d(penModel), pose);
    const scale = Math.min((width - 8) / (full.maxX - full.minX), (height - 12) / (full.maxY - full.minY));
    const fitted = { ...pose, scale };
    const box = penBounds(pen3d(penModel), fitted);
    ctx.setTransform(dpr, 0, 0, dpr,
      ((width - (box.maxX - box.minX)) / 2 - box.minX) * dpr, ((height - (box.maxY - box.minY)) / 2 - box.minY - 2) * dpr);
    renderPenShadow(ctx, penModel, fitted, dpr);
    renderPen(ctx, penModel, inkId, fitted);
  }, [penModel, inkId, width, height]);
  return <canvas ref={canvas} className="block shrink-0" style={{ width, height }} aria-hidden="true" />;
}
