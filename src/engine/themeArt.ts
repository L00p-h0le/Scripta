import type { NotebookTheme, PaperTexture } from './themes';

interface Sheet { width: number; height: number; header: number; margin: number }

const TILE = 256;
const patterns = new Map<string, CanvasPattern | null>();

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function textureTile(kind: PaperTexture, grain: string) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = TILE * 2;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;
  ctx.scale(2, 2);
  const next = random(kind.length * 7919 + 17);
  const ink = (alpha: number) => `rgba(${grain}, ${alpha})`;
  // Marks that cross a tile edge are repeated on the far side so the tile repeats without a seam.
  const wrapped = (x: number, y: number, reach: number, draw: (x: number, y: number) => void) => {
    for (const dx of x < reach ? [0, TILE] : x > TILE - reach ? [0, -TILE] : [0]) {
      for (const dy of y < reach ? [0, TILE] : y > TILE - reach ? [0, -TILE] : [0]) draw(x + dx, y + dy);
    }
  };

  if (kind === 'speckle' || kind === 'fiber') {
    for (let i = 0; i < (kind === 'speckle' ? 300 : 140); i++) {
      const radius = 0.35 + next() * 0.75;
      ctx.fillStyle = ink(0.035 + next() * 0.06);
      wrapped(next() * TILE, next() * TILE, 2, (x, y) => {
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      });
    }
  }
  if (kind === 'fiber') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const length = 7 + next() * 22;
      const angle = next() * Math.PI;
      const bend = (next() - 0.5) * 9;
      ctx.strokeStyle = ink(0.04 + next() * 0.06);
      ctx.lineWidth = 0.45 + next() * 0.5;
      wrapped(next() * TILE, next() * TILE, 30, (x, y) => {
        const ex = x + Math.cos(angle) * length;
        const ey = y + Math.sin(angle) * length;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo((x + ex) / 2 - Math.sin(angle) * bend, (y + ey) / 2 + Math.cos(angle) * bend, ex, ey);
        ctx.stroke();
      });
    }
  }
  if (kind === 'laid') {
    ctx.fillStyle = ink(0.03);
    for (let y = 0; y < TILE; y += 4) ctx.fillRect(0, y, TILE, 0.7);
    ctx.fillStyle = ink(0.035);
    for (let x = 16; x < TILE; x += 64) ctx.fillRect(x, 0, 0.8, TILE);
  }
  if (kind === 'weave') {
    for (let y = 0; y < TILE; y += 4) {
      ctx.fillStyle = ink(0.018 + next() * 0.022);
      ctx.fillRect(0, y, TILE, 0.8);
    }
    for (let x = 0; x < TILE; x += 4) {
      ctx.fillStyle = ink(0.014 + next() * 0.02);
      ctx.fillRect(x, 0, 0.8, TILE);
    }
  }
  if (kind === 'halftone') {
    ctx.fillStyle = ink(0.055);
    for (let row = 0; row < TILE / 8; row++) {
      for (let x = row % 2 ? 4 : 0; x < TILE; x += 8) {
        ctx.beginPath(); ctx.arc(x + 0.5, row * 8 + 0.5, 0.85, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  return tile;
}

function paperTexture(ctx: CanvasRenderingContext2D, theme: NotebookTheme) {
  if (theme.texture === 'none') return null;
  let pattern = patterns.get(theme.id);
  if (pattern === undefined) {
    const tile = textureTile(theme.texture, theme.grain);
    pattern = tile ? ctx.createPattern(tile, 'repeat') : null;
    pattern?.setTransform?.(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
    patterns.set(theme.id, pattern);
  }
  return pattern;
}

/** Fills the visible slice of the sheet with the theme's paper tone, texture and edge shading. */
export function drawPaperGround(ctx: CanvasRenderingContext2D, sheet: Sheet, theme: NotebookTheme, top: number, bottom: number) {
  const { width, height } = sheet;
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, top, width, bottom - top);
  const texture = paperTexture(ctx, theme);
  if (texture) {
    ctx.fillStyle = texture;
    ctx.fillRect(0, top, width, bottom - top);
  }
  if (!theme.edge) return;
  const reach = width < 580 ? 46 : 96;
  const shade = (x0: number, y0: number, x1: number, y1: number) => {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, `rgba(${theme.edge}, 0.11)`);
    gradient.addColorStop(1, `rgba(${theme.edge}, 0)`);
    ctx.fillStyle = gradient;
  };
  shade(0, 0, reach, 0);
  ctx.fillRect(0, top, reach, bottom - top);
  shade(width, 0, width - reach, 0);
  ctx.fillRect(width - reach, top, reach, bottom - top);
  if (top < reach) {
    shade(0, 0, 0, reach);
    ctx.fillRect(0, 0, width, reach);
  }
  if (bottom > height - reach) {
    shade(0, height, 0, height - reach);
    ctx.fillRect(0, height - reach, width, reach);
  }
}

/**
 * Draws a theme's frame, corner pieces and header flourish in sheet coordinates.
 * The caller clips to the visible slice, so every shape here can be drawn whole.
 */
export function drawThemeOrnaments(ctx: CanvasRenderingContext2D, sheet: Sheet, theme: NotebookTheme) {
  const { width: W, height: H, header, margin } = sheet;
  const compact = W < 580;
  const q = compact ? 0.62 : 1;
  const m = compact ? 8 : 14;
  const [first, second, third] = theme.accents;
  const left = margin - 12;
  const right = W - left;
  const corners: [number, number, number, number][] = [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]];
  const frame = (inset: number, lineWidth: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  };
  const diamond = (x: number, y: number, size: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size); ctx.lineTo(x + size, y); ctx.lineTo(x, y + size); ctx.lineTo(x - size, y);
    ctx.closePath(); ctx.fill();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (theme.id === 'gothic') {
    frame(m, 1.7, first);
    frame(m + 4.5, 0.7, first);
    ctx.globalAlpha = 0.75;
    frame(m + 8, 0.55, second);
    ctx.globalAlpha = 1;
    for (const [x, y, sx, sy] of corners) {
      const cx = x + sx * (m + 2.25);
      const cy = y + sy * (m + 2.25);
      diamond(cx, cy, 8.5 * q, theme.paper);
      diamond(cx, cy, 7 * q, first);
      diamond(cx, cy, 3.2 * q, third);
      ctx.fillStyle = second;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        ctx.beginPath();
        ctx.arc(cx + sx * dx * 12.5 * q, cy + sy * dy * 12.5 * q, 1.9 * q, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = second;
    ctx.fillRect(left, header + 2.5, right - left, 0.7);
    diamond(W / 2, header + 0.5, 5.5 * q, theme.paper);
    diamond(W / 2, header + 0.5, 4.2 * q, first);
    diamond(W / 2 - 11 * q, header + 0.5, 2 * q, third);
    diamond(W / 2 + 11 * q, header + 0.5, 2 * q, third);
    diamond(W / 2, H - m - 2.25, 6.5 * q, theme.paper);
    diamond(W / 2, H - m - 2.25, 5 * q, second);
  } else if (theme.id === 'renaissance') {
    frame(m, 1, theme.headerRule);
    frame(m + 5, 0.6, theme.headerRule);
    ctx.strokeStyle = first;
    ctx.lineWidth = 0.95;
    for (const [x, y, sx, sy] of corners) {
      const ox = x + sx * (m + 5);
      const oy = y + sy * (m + 5);
      const point = (px: number, py: number): [number, number] => [ox + sx * px * q, oy + sy * py * q];
      ctx.globalAlpha = 0.8;
      for (const swap of [false, true]) {
        const at = (px: number, py: number) => (swap ? point(py, px) : point(px, py));
        ctx.beginPath();
        ctx.moveTo(...at(4, 4));
        ctx.bezierCurveTo(...at(24, 1), ...at(34, 15), ...at(22, 21));
        ctx.bezierCurveTo(...at(15, 24), ...at(11, 16), ...at(17, 14));
        ctx.stroke();
      }
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = second;
      ctx.beginPath(); ctx.arc(...point(6, 6), 1.7 * q, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const cx = W / 2;
    ctx.fillStyle = theme.paper;
    ctx.fillRect(cx - 24 * q, header - 4, 48 * q, 8);
    ctx.fillStyle = first;
    ctx.globalAlpha = 0.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 3.5 * q, header + 0.5);
      ctx.quadraticCurveTo(cx + side * 11 * q, header - 5 * q, cx + side * 20 * q, header + 0.5);
      ctx.quadraticCurveTo(cx + side * 11 * q, header + 6 * q, cx + side * 3.5 * q, header + 0.5);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = second;
    ctx.beginPath(); ctx.arc(cx, header + 0.5, 1.9 * q, 0, Math.PI * 2); ctx.fill();
  } else if (theme.id === 'bohemian') {
    ctx.strokeStyle = first;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (let x = left; x <= right; x += 2) ctx.lineTo(x, header + 2.5 + Math.sin(x / 6.5) * 1.7);
    ctx.stroke();
    ctx.fillStyle = third;
    for (let x = left + 10; x < right; x += 27.5) {
      ctx.beginPath(); ctx.arc(x, header + 7.5, 1.05, 0, Math.PI * 2); ctx.fill();
    }
    // Quarter mandalas tucked into two opposite corners.
    for (const [x, y, start] of [[W, 0, Math.PI / 2], [0, H, -Math.PI / 2]]) {
      const petals = 5;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = first;
      for (let i = 0; i < petals; i++) {
        const angle = start + ((i + 0.5) / petals) * (Math.PI / 2);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const spread = 6.2 * q;
        ctx.beginPath();
        ctx.moveTo(x + cos * 19 * q, y + sin * 19 * q);
        ctx.quadraticCurveTo(x + cos * 31 * q - sin * spread, y + sin * 31 * q + cos * spread, x + cos * 42 * q, y + sin * 42 * q);
        ctx.quadraticCurveTo(x + cos * 31 * q + sin * spread, y + sin * 31 * q - cos * spread, x + cos * 19 * q, y + sin * 19 * q);
        ctx.fill();
      }
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = third;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 15 * q, start, start + Math.PI / 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = second;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, 17.5 * q, start, start + Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 52 * q, start, start + Math.PI / 2); ctx.stroke();
      ctx.fillStyle = second;
      for (let i = 0; i <= 9; i++) {
        const angle = start + (i / 9) * (Math.PI / 2);
        ctx.beginPath(); ctx.arc(x + Math.cos(angle) * 47 * q, y + Math.sin(angle) * 47 * q, 1.25 * q, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (theme.id === 'bauhaus') {
    ctx.fillStyle = theme.headerRule;
    ctx.fillRect(left, header - 2.5, right - left, 3);
    [first, third, second].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(left + index * 20 * q, header + 0.5, 20 * q, 4 * q);
    });
    const bx = W - m - 4;
    const by = H - m - 4;
    ctx.fillStyle = second;
    ctx.fillRect(bx - 50 * q, by - 22 * q, 22 * q, 22 * q);
    ctx.fillStyle = third;
    ctx.beginPath();
    ctx.moveTo(bx - 40 * q, by - 22 * q); ctx.lineTo(bx - 14 * q, by - 22 * q); ctx.lineTo(bx - 27 * q, by - 46 * q);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = first;
    ctx.beginPath(); ctx.arc(bx - 13 * q, by - 13 * q, 13 * q, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = theme.headerRule;
    ctx.fillRect(bx - 62 * q, by + 1, 62 * q, 2);
  } else if (theme.id === 'retro') {
    const bands = [third, second, first, '#6B3E26'];
    ctx.lineCap = 'butt';
    ctx.lineWidth = 6.4 * q;
    ctx.globalAlpha = 0.92;
    for (const [x, y, start] of [[W, 0, Math.PI / 2], [0, H, -Math.PI / 2]]) {
      bands.forEach((color, index) => {
        ctx.strokeStyle = color;
        ctx.beginPath(); ctx.arc(x, y, (25 + index * 8) * q, start, start + Math.PI / 2); ctx.stroke();
      });
    }
    ctx.globalAlpha = 0.9;
    [second, third].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(left, header + 3 + index * 3.4, right - left, 1.5);
    });
  } else if (theme.id === 'deco') {
    frame(m, 1.3, first);
    frame(m + 4, 0.6, first);
    ctx.strokeStyle = first;
    ctx.lineWidth = 1;
    for (const [x, y, sx, sy] of corners) {
      const ox = x + sx * (m + 4);
      const oy = y + sy * (m + 4);
      const step = 6.5 * q;
      ctx.beginPath();
      ctx.moveTo(ox + sx * step * 3, oy);
      for (let i = 3; i > 0; i--) {
        ctx.lineTo(ox + sx * step * i, oy + sy * step * (4 - i));
        ctx.lineTo(ox + sx * step * (i - 1), oy + sy * step * (4 - i));
      }
      ctx.stroke();
      ctx.fillStyle = second;
      ctx.fillRect(ox + sx * 2.2 * q - (sx < 0 ? 3.4 * q : 0), oy + sy * 2.2 * q - (sy < 0 ? 3.4 * q : 0), 3.4 * q, 3.4 * q);
    }
    ctx.fillStyle = first;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(left, header + 3, right - left, 0.7);
    ctx.globalAlpha = 1;
    ctx.fillStyle = second;
    ctx.fillRect(W / 2 - 34 * q, header - 0.5, 24 * q, 2.2);
    ctx.fillRect(W / 2 + 10 * q, header - 0.5, 24 * q, 2.2);
    diamond(W / 2, header + 0.6, 6 * q, theme.paper);
    diamond(W / 2, header + 0.6, 4.6 * q, first);
    diamond(W / 2, header + 0.6, 2 * q, second);
    const sy = H - m - 4;
    ctx.strokeStyle = first;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let k = -7; k <= 7; k++) {
      const angle = -Math.PI / 2 + (k * Math.PI) / 15;
      const reach = (k % 2 ? 21 : 30) * q;
      ctx.moveTo(W / 2 + Math.cos(angle) * 8 * q, sy + Math.sin(angle) * 8 * q);
      ctx.lineTo(W / 2 + Math.cos(angle) * reach, sy + Math.sin(angle) * reach);
    }
    ctx.stroke();
    ctx.fillStyle = first;
    ctx.beginPath(); ctx.arc(W / 2, sy, 6 * q, Math.PI, 0); ctx.fill();
  } else if (theme.id === 'zen') {
    const end = left + (right - left) * 0.44;
    ctx.fillStyle = second;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(left - 2, header - 1.4);
    ctx.bezierCurveTo(left + 60, header - 3.4, end - 90, header - 0.4, end, header + 0.2);
    ctx.bezierCurveTo(end - 70, header + 1.6, left + 70, header + 3.6, left + 2, header + 2.6);
    ctx.quadraticCurveTo(left - 6, header + 1, left - 2, header - 1.4);
    ctx.fill();
    ctx.strokeStyle = theme.paper;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(end - 130, header + 0.7); ctx.lineTo(end - 20, header + 0.5);
    ctx.moveTo(end - 190, header + 1.5); ctx.lineTo(end - 70, header + 1.1);
    ctx.stroke();
    const size = 23 * q;
    const x = W - m - 8 * q - size;
    const y = H - m - 8 * q - size;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = first;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, size, size, 3.2 * q); else ctx.rect(x, y, size, size);
    ctx.fill();
    ctx.strokeStyle = theme.paper;
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 1.7 * q;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of [[5.5, 6, 17.5, 6], [6.5, 11.5, 16.5, 11.5], [4.5, 17, 18.5, 17], [11.5, 6, 11.5, 17]]) {
      ctx.moveTo(x + x0 * q, y + y0 * q); ctx.lineTo(x + x1 * q, y + y1 * q);
    }
    ctx.stroke();
  }
  ctx.restore();
}
