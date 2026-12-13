import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const saved = (page: Page) => expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
const title = (page: Page) => page.getByRole('textbox', { name: 'Note title' });
const editor = (page: Page) => page.getByRole('textbox', { name: 'Note text' });
const stage = (page: Page) => page.getByTestId('notepad-stage');

test('lets the pen extend above the sheet and fit near a narrow viewport edge', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const art = page.locator('[data-pen-art]');
  await editor(page).fill('Ink');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '3');
  const sheet = await stage(page).boundingBox();
  const pen = await art.boundingBox();
  assert.ok(sheet && pen);
  expect(pen.y).toBeLessThan(sheet.y);
  await expect(stage(page).locator('[data-pen-art]')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 780 });
  await editor(page).fill('MMMMMMMMMMMM');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '12');
  const compactPen = await art.boundingBox();
  assert.ok(compactPen);
  expect(compactPen.x).toBeGreaterThan(240);
  expect(compactPen.x + compactPen.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.setViewportSize({ width: 520, height: 780 });
  await editor(page).fill('MMMMMMMMMMMMMMMMM');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '17');
  await expect.poll(async () => (await art.boundingBox())?.x ?? 0).toBeGreaterThan(390);
  const wideMobilePen = await art.boundingBox();
  const topbar = await page.locator('.scripta-topbar').boundingBox();
  assert.ok(wideMobilePen && topbar);
  expect(wideMobilePen.y).toBeGreaterThanOrEqual(topbar.y + topbar.height);
  expect(wideMobilePen.x + wideMobilePen.width).toBeLessThanOrEqual(520);
});

test('types and edits on the sheet in Paper view', async ({ page }) => {
  await page.goto('/');
  const paper = page.getByRole('region', { name: 'Handwriting paper' });
  const input = paper.getByRole('textbox', { name: 'Note text' });
  const sheet = await stage(page).boundingBox();
  expect(await input.boundingBox()).toEqual(sheet);
  await expect(input).toHaveCSS('opacity', '0');
  await input.click({ position: { x: 57, y: 100 } });
  await expect(input).toBeFocused();
  await page.keyboard.type('Ink');
  await expect(stage(page)).toHaveAttribute('data-writing-state', 'writing');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '3');
  await expect(paper.locator('.paper-caret')).toBeVisible();

  await input.click({ position: { x: 57, y: 100 } });
  await page.keyboard.type('New ');
  await expect(input).toHaveValue('New Ink');
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(stage(page)).toBeHidden();
  await expect(editor(page)).toHaveCSS('opacity', '1');
  await expect(editor(page)).toHaveValue('New Ink');
});

test('keeps the paper centered when the desktop Studio is toggled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const paper = await stage(page).boundingBox();
  assert.ok(paper);
  expect(paper.x + paper.width / 2).toBeCloseTo(720, 0);
  const studio = page.getByRole('complementary', { name: 'Pen and writing settings' });
  await expect(studio.getByRole('radiogroup', { name: 'Ink color' })).toBeVisible();
  await expect(studio.getByRole('group', { name: 'Paper stock' })).toBeVisible();
  await expect(studio.getByRole('button', { name: 'Pen sound' })).toBeVisible();
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await expect(studio).toBeHidden();
  expect(await stage(page).boundingBox()).toEqual(paper);
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await expect(studio).toBeVisible();
  expect(await stage(page).boundingBox()).toEqual(paper);
});

test('opens the Studio as a sidebar drawer on compact screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  const paper = await stage(page).boundingBox();
  const studioToggle = page.getByRole('button', { name: 'Studio', exact: true });
  const studio = page.getByRole('dialog', { name: 'Writing Studio drawer' });
  await studioToggle.click();
  await expect(studio.getByRole('button', { name: 'Parchment', exact: true })).toBeVisible();
  expect(await stage(page).boundingBox()).toEqual(paper);
  await studio.getByRole('button', { name: 'Parchment', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
  await expect(studioToggle).toBeFocused();
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'parchment');
  expect(await stage(page).boundingBox()).toEqual(paper);
});

test('migrates the original note and keeps each note and its settings after reload', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('scripta:note:v1')) {
      localStorage.setItem('scripta:note:v1', 'A saved line.');
      localStorage.setItem('scripta:prefs:v3', JSON.stringify({ inkId: 'cobalt', paperStyle: 'grid', penModel: 'technical' }));
    }
  });
  await page.goto('/');
  await saved(page);
  await expect(editor(page)).toHaveValue('A saved line.');
  await expect(stage(page)).toHaveAttribute('data-pen-model', 'architect');
  await title(page).fill('Original');

  await page.getByRole('button', { name: 'New note' }).click();
  await expect(title(page)).toBeFocused();
  await expect(editor(page)).toHaveValue('');
  await title(page).fill('Second');
  await page.getByRole('button', { name: 'Parchment', exact: true }).click();
  await editor(page).fill('A different line.');

  await page.getByRole('button', { name: /^Original/ }).click();
  await expect(editor(page)).toHaveValue('A saved line.');
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'grid');
  await page.getByRole('button', { name: /^Second/ }).click();
  await saved(page);
  await page.reload();
  await expect(title(page)).toHaveValue('Second');
  await expect(editor(page)).toHaveValue('A different line.');
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'parchment');
  await expect(page.getByRole('list', { name: 'Saved notes' }).getByRole('listitem')).toHaveCount(2);
});

test('interrupts replay and demo without dropping text, and restores a cleared note', async ({ page }) => {
  await page.goto('/');
  const complete = 'First comes the introduction. The ending must survive an interrupted replay.';
  await editor(page).fill(complete);
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await expect(stage(page)).toHaveAttribute('data-playback-mode', 'replay');
  await expect(stage(page)).toHaveAttribute('data-writing-state', 'writing');
  await editor(page).press('Home');
  await editor(page).press('Shift+ArrowRight');
  await editor(page).press('L');
  await expect(editor(page)).toHaveValue(`L${complete.slice(1)}`);
  await expect(stage(page)).toHaveAttribute('data-playback-mode', 'note');
  await page.getByRole('button', { name: 'Demo', exact: true }).click();
  await expect(stage(page)).toHaveAttribute('data-playback-mode', 'demo');
  await expect(editor(page)).toHaveValue(`L${complete.slice(1)}`);
  await page.getByRole('button', { name: 'Back to note' }).click();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(editor(page)).toHaveValue('');
  await editor(page).press('Control+z');
  await expect(editor(page)).toHaveValue(`L${complete.slice(1)}`);
  await editor(page).press('Control+Shift+z');
  await expect(editor(page)).toHaveValue('');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await saved(page);
  await page.reload();
  await expect(editor(page)).toHaveValue(`L${complete.slice(1)}`);
});

test('preserves ink through native editing and undo, and allows keyboard focus to leave the editor', async ({ page }) => {
  await page.goto('/');
  await editor(page).fill('black');
  await page.getByRole('radio', { name: /cobalt/i }).click();
  await editor(page).press('End');
  await editor(page).pressSequentially(' blue');
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(stage(page)).toBeHidden();
  await editor(page).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await saved(page);

  const ink = await page.evaluate(() => new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open('scripta');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const request = db.transaction('notes').objectStore('notes').getAll();
      request.onerror = () => { db.close(); reject(request.error); };
      request.onsuccess = () => { db.close(); resolve(request.result[0].runs); };
    };
  }));
  expect(ink).toEqual([{ text: 'black', inkId: 'obsidian' }, { text: ' blue', inkId: 'cobalt' }]);
});

test('exports the complete note while replay is paused before the end', async ({ page }) => {
  await page.goto('/');
  await title(page).fill('A complete note');
  const text = 'A line just typed.\nThis ending should appear.\n漢字 and café.\n'.repeat(18);
  await editor(page).fill(text);
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(stage(page)).toHaveAttribute('data-writing-state', 'paused');
  await page.locator('summary').click();

  async function getDownload(button: string) {
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: button, exact: true }).click(),
    ]);
    return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
  }

  const partialPlayback = await getDownload('Download PNG');
  expect(partialPlayback.name).toBe('A complete note.png');
  expect(partialPlayback.bytes.subarray(1, 4).toString()).toBe('PNG');
  expect(partialPlayback.bytes.readUInt32BE(20)).toBeGreaterThan(1000);
  expect((await getDownload('Download text')).bytes.toString()).toBe(text);
  await saved(page);
  await page.reload();
  await expect(stage(page)).toHaveAttribute('data-writing-state', 'idle');
  await page.locator('summary').click();
  expect((await getDownload('Download PNG')).bytes.equals(partialPlayback.bytes)).toBe(true);
});

test('opens and closes the Notes drawer at 320 pixels and creates a note from it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const notes = page.getByRole('button', { name: 'Notes', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Notes drawer' });
  await notes.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(notes).toBeFocused();
  await notes.click();
  await dialog.getByRole('button', { name: 'New note' }).click();
  await expect(dialog).toBeHidden();
  await expect(title(page)).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('keeps both edits when the same note is written in two tabs', async ({ page, context }) => {
  await page.goto('/');
  await saved(page);
  const other = await context.newPage();
  await other.goto('/');
  await saved(other);
  await editor(page).fill('First tab');
  await saved(page);
  await editor(other).fill('Second tab');
  await expect(other.getByText(/saved as a separate copy/)).toBeVisible();
  await expect(title(other)).toHaveValue('Untitled note (conflict copy)');
  await expect(editor(other)).toHaveValue('Second tab');
  await other.getByRole('button', { name: 'Untitled note First tab', exact: true }).click();
  await expect(editor(other)).toHaveValue('First tab');
});

test('can cancel and download an animated replay clip', async ({ page }) => {
  await page.goto('/');
  await editor(page).fill('Ink.');
  await page.locator('summary').click();
  const clip = page.getByRole('button', { name: 'Download replay clip', exact: true });
  test.skip(await clip.isDisabled(), 'This browser does not provide a supported recording format');
  await clip.click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Recording canceled.')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), clip.click()]);
  expect(download.suggestedFilename()).toMatch(/\.(webm|mp4)$/);
  expect((await readFile(await download.path())).length).toBeGreaterThan(1000);
});

test('commits input composition as a single undoable edit', async ({ page, context }) => {
  await page.goto('/');
  await editor(page).fill('Before after');
  await editor(page).evaluate((input: HTMLTextAreaElement) => input.setSelectionRange(7, 7));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'に', selectionStart: 1, selectionEnd: 1 });
  await cdp.send('Input.imeSetComposition', { text: 'にほん', selectionStart: 3, selectionEnd: 3 });
  await cdp.send('Input.insertText', { text: '日本' });
  await expect(editor(page)).toHaveValue('Before 日本after');
  await editor(page).press('Control+z');
  await expect(editor(page)).toHaveValue('Before after');
});

test('keeps unsaved text available and retries a failed write', async ({ page }) => {
  await page.goto('/');
  await saved(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.name === 'notes') {
        IDBObjectStore.prototype.put = put;
        throw new DOMException('Storage is full', 'QuotaExceededError');
      }
      return put.call(this, value, key);
    };
  });
  await editor(page).fill('Keep this text');
  await expect(page.getByText('Unable to save')).toBeVisible();
  await expect(editor(page)).toHaveValue('Keep this text');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await saved(page);
  await page.reload();
  await expect(editor(page)).toHaveValue('Keep this text');
});

test('pastes a long note on a compact screen and stops requesting frames when settled', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 750 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    let frames = 0;
    const requestFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => requestFrame((now) => { frames++; callback(now); });
    document.addEventListener('scripta:test-frames', (event) => {
      (event as CustomEvent<{ frames: number }>).detail.frames = frames;
    });
  });
  await page.goto('/');
  const text = 'A long pasted note keeps every line.\n'.repeat(150);
  await page.evaluate((text) => navigator.clipboard.writeText(text), text);
  await editor(page).focus();
  await editor(page).press('Control+v');
  await expect(editor(page)).toHaveValue(text);
  await expect(stage(page)).toHaveAttribute('data-rendered-count', String(text.length));
  await expect(stage(page)).toHaveAttribute('data-writing-state', 'idle');
  const idleFrames = await page.evaluate(async () => {
    const readFrames = () => {
      const detail = { frames: 0 };
      document.dispatchEvent(new CustomEvent('scripta:test-frames', { detail }));
      return detail.frames;
    };
    const before = readFrames();
    await new Promise((resolve) => setTimeout(resolve, 250));
    return readFrames() - before;
  });
  expect(idleFrames).toBeLessThanOrEqual(1);
});
