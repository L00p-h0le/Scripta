import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_STATIONERY, type InkRun } from '../notes/document';
import { paperLayout } from './paper';
import { WritingPlayback } from './playback';

const measure = () => 16;

test('layout keeps ink runs, line breaks, graphemes and fallback text', () => {
  const runs: InkRun[] = [{ text: 'a\ne\u0301', inkId: 'cobalt' }, { text: '🖋️漢', inkId: 'pine' }];
  const layout = paperLayout(runs, DEFAULT_STATIONERY, 320, measure);
  assert.deepEqual(layout.glyphs.map(({ char, line, inkId }) => [char, line, inkId]), [
    ['a', 0, 'cobalt'], ['\n', 0, 'cobalt'], ['e\u0301', 1, 'cobalt'], ['🖋️', 1, 'pine'], ['漢', 1, 'pine'],
  ]);
  assert.ok(layout.glyphs[0].strokes.length);
  assert.equal(layout.glyphs[4].strokes.length, 0);
  assert.ok(layout.glyphs[4].advance > 0);
});

test('incremental layout agrees with a full layout after wrapping', () => {
  const text = 'The quicker brown fox rests by a river. '.repeat(8);
  const before = paperLayout([{ text, inkId: 'obsidian' }], DEFAULT_STATIONERY, 320, measure);
  const runs: InkRun[] = [{ text, inkId: 'obsidian' }, { text: 'Next line.\nThe end.', inkId: 'pine' }];
  const updated = paperLayout(runs, DEFAULT_STATIONERY, 320, measure, before);
  const full = paperLayout(runs, DEFAULT_STATIONERY, 320, measure);
  assert.equal(updated.glyphs[0], before.glyphs[0]);
  assert.deepEqual(updated, full);
});

test('playback finishes its snapshot and stops scheduling drying frames', () => {
  const layout = paperLayout([{ text: 'An ink line.\n漢', inkId: 'cobalt' }], DEFAULT_STATIONERY, 320, measure);
  const playback = new WritingPlayback(layout);
  let now = 0;
  for (; now < 15_000 && playback.isWriting; now += 16) playback.advance(16, now, DEFAULT_STATIONERY, false, false);
  assert.equal(playback.index, layout.glyphs.length);
  assert.deepEqual(playback.point, { ...layout.cursor, dx: 1, dy: 0 });
  assert.ok(playback.needsFrame(now));
  assert.equal(playback.needsFrame(now + 1500), false);
  assert.equal(layout.text, 'An ink line.\n漢');
});
