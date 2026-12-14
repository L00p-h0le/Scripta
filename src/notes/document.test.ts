import assert from 'node:assert/strict';
import test from 'node:test';
import { createNote, legacyNote, normalizeStationery, noteText, replaceInkRuns, textReplacement, type InkRun } from './document';
import { nextSavedNote } from './library';

test('legacy note retains its text and validates migrated stationery', () => {
  const values = new Map([
    ['scripta:note:v1', 'Line one\nLine two'],
    ['scripta:prefs:v2', JSON.stringify({ penModel: 'technical', inkId: 'cobalt', nibWeight: 'invalid', motionSpeed: 9, paperStyle: 'grid' })],
  ]);
  const note = legacyNote({ getItem: (key) => values.get(key) ?? null });
  assert.deepEqual(note.runs, [{ text: 'Line one\nLine two', inkId: 'cobalt' }]);
  assert.equal(note.stationery.penModel, 'architect');
  assert.equal(note.stationery.nibWeight, 'medium');
  assert.equal(note.stationery.motionSpeed, 1);
  assert.equal(note.stationery.paperStyle, 'grid');
  assert.equal(note.stationery.notebookTheme, 'modern');
});

test('notebook themes are validated and the old parchment stock becomes the Renaissance theme', () => {
  assert.equal(normalizeStationery({ notebookTheme: 'deco' }).notebookTheme, 'deco');
  assert.equal(normalizeStationery({ notebookTheme: 'vaporwave' }).notebookTheme, 'modern');
  const parchment = normalizeStationery({ paperStyle: 'parchment', inkId: 'walnut' });
  assert.deepEqual([parchment.notebookTheme, parchment.paperStyle, parchment.inkId], ['renaissance', 'blank', 'walnut']);
  assert.equal(normalizeStationery({ paperStyle: 'parchment', notebookTheme: 'zen' }).notebookTheme, 'zen');
  assert.equal(normalizeStationery({ penModel: 'glass' }).penModel, 'glass');
});

test('replacement across ink runs keeps the style of unaffected text', () => {
  const before: InkRun[] = [{ text: 'abc', inkId: 'obsidian' }, { text: 'def', inkId: 'cobalt' }];
  assert.deepEqual(replaceInkRuns(before, 2, 4, '🖋️', 'pine'), [
    { text: 'ab', inkId: 'obsidian' }, { text: '🖋️', inkId: 'pine' }, { text: 'ef', inkId: 'cobalt' },
  ]);
  assert.equal(noteText(before), 'abcdef');
});

test('selection and caret disambiguate repeated text edits', () => {
  assert.deepEqual(textReplacement('aaaa', 'aaaaa', { start: 1, end: 1 }, 2), { start: 1, end: 1, text: 'a' });
  assert.deepEqual(textReplacement('aaaa', 'aaa', { start: 2, end: 2 }, 1), { start: 1, end: 2, text: '' });
});

test('matching revisions advance and conflicting writes preserve a copy', () => {
  const note = createNote(undefined, 'Your own text');
  const first = nextSavedNote(note);
  assert.equal(first.id, note.id);
  assert.equal(first.revision, 1);
  const copy = nextSavedNote(note, first);
  assert.notEqual(copy.id, first.id);
  assert.equal(copy.title, 'Untitled note (conflict copy)');
  assert.equal(noteText(copy.runs), 'Your own text');
});
