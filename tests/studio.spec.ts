import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const saved = (page: Page) => expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
const title = (page: Page) => page.getByRole('textbox', { name: 'Note title' });
const editor = (page: Page) => page.getByRole('textbox', { name: 'Note text' });
const stage = (page: Page) => page.getByTestId('notepad-stage');
const studioToggle = (page: Page) => page.getByRole('button', { name: 'Studio', exact: true });
const studioDialog = (page: Page) => page.getByRole('dialog', { name: 'Writing Studio' });

/** Opens the Studio popover, on the given tab, and returns it. */
async function openStudio(page: Page, tab?: 'Theme' | 'Pen' | 'Ink & Paper' | 'Hand') {
  const studio = studioDialog(page);
  if (!(await studio.isVisible())) await studioToggle(page).click();
  await expect(studio).toBeVisible();
  if (tab) await studio.getByRole('tab', { name: tab, exact: true }).click();
  return studio;
}

/** Where the pen is actually painted on the page, and where its nib touches the paper. */
const paintedPen = (page: Page) => page.locator('[data-pen-art]').evaluate((canvas: HTMLCanvasElement) => {
  const { width, height } = canvas;
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] < 48) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  const box = canvas.getBoundingClientRect();
  const scale = box.width / width;
  // The nib is drawn 80px into the 480px canvas.
  const nib = { x: box.x + box.width / 6, y: box.y + box.height / 6 };
  if (right < 0) return { painted: false, left: 0, top: 0, right: 0, bottom: 0, nib };
  return {
    painted: true, nib,
    left: box.x + left * scale, top: box.y + top * scale,
    right: box.x + (right + 1) * scale, bottom: box.y + (bottom + 1) * scale,
  };
});

test('holds the pen at a writing angle and keeps it on screen near a narrow viewport edge', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await editor(page).fill('Ink');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '3');
  await expect.poll(async () => (await paintedPen(page)).painted).toBe(true);
  const sheet = await stage(page).boundingBox();
  const pen = await paintedPen(page);
  assert.ok(sheet);
  // The nib rests on the line just written; the barrel leans back toward the writer's hand.
  expect(pen.nib.x).toBeGreaterThan(sheet.x);
  expect(pen.nib.x).toBeLessThan(sheet.x + sheet.width / 2);
  expect(pen.nib.y).toBeGreaterThan(sheet.y);
  expect(pen.left).toBeGreaterThan(pen.nib.x - 12);
  expect(pen.top).toBeGreaterThan(pen.nib.y - 12);
  expect(pen.right - pen.nib.x).toBeGreaterThan(110);
  expect(pen.bottom - pen.nib.y).toBeGreaterThan(90);
  // Seen in perspective, the far end of the barrel is drawn wider than the nib end.
  expect(Math.hypot(pen.right - pen.nib.x, pen.bottom - pen.nib.y)).toBeLessThan(300);
  // The pen is not clipped by the sheet, so it can reach past the paper's edge.
  await expect(stage(page).locator('[data-pen-art]')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 780 });
  await editor(page).fill('MMMMMMMMMMMM');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '12');
  await expect.poll(async () => (await paintedPen(page)).nib.x).toBeGreaterThan(240);
  await expect.poll(async () => (await paintedPen(page)).right).toBeLessThanOrEqual(390);
  const compactPen = await paintedPen(page);
  expect(compactPen.painted).toBe(true);
  expect(compactPen.left).toBeGreaterThanOrEqual(0);
  expect(compactPen.bottom).toBeGreaterThan(compactPen.nib.y + 60);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.setViewportSize({ width: 520, height: 780 });
  await editor(page).fill('MMMMMMMMMMMMMMMMM');
  await expect(stage(page)).toHaveAttribute('data-rendered-count', '17');
  await expect.poll(async () => (await paintedPen(page)).nib.x).toBeGreaterThan(390);
  await expect.poll(async () => (await paintedPen(page)).right).toBeLessThanOrEqual(520);
  const wideMobilePen = await paintedPen(page);
  const topbar = await page.locator('.scripta-topbar').boundingBox();
  assert.ok(topbar);
  expect(wideMobilePen.top).toBeGreaterThanOrEqual(topbar.y + topbar.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(520);
});

test('draws every pen in the Studio and on the paper', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await editor(page).fill('Ink');
  const studio = await openStudio(page, 'Pen');
  const pens = studio.getByRole('radiogroup', { name: 'Pen instrument' }).getByRole('radio');
  await expect(pens).toHaveCount(8);
  const seen = new Set<string>();
  for (let index = 0; index < 8; index++) {
    await pens.nth(index).click();
    await expect(pens.nth(index)).toHaveAttribute('aria-checked', 'true');
    const model = await stage(page).getAttribute('data-pen-model');
    assert.ok(model);
    seen.add(model);
    await expect.poll(async () => {
      const pen = await paintedPen(page);
      return pen.painted && pen.right - pen.nib.x > 90 && pen.bottom - pen.nib.y > 70;
    }).toBe(true);
    // Each card shows a still of its own pen.
    const thumbnail = await pens.nth(index).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
      let painted = 0;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 48) painted++;
      return painted / (canvas.width * canvas.height);
    });
    expect(thumbnail).toBeGreaterThan(0.04);
  }
  expect([...seen].sort()).toEqual(['architect', 'brass', 'fountain', 'glass', 'gothic', 'meister', 'quill', 'retro']);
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

test('opens the Studio as a popover under its button without moving the paper', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const paper = await stage(page).boundingBox();
  assert.ok(paper);
  expect(paper.x + paper.width / 2).toBeCloseTo(720, 0);
  const toggle = studioToggle(page);
  const studio = studioDialog(page);
  await expect(studio).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await toggle.click();
  await expect(studio).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(studio).toHaveCSS('opacity', '1');
  const [button, panel] = [await toggle.boundingBox(), await studio.boundingBox()];
  assert.ok(button && panel);
  expect(panel.y).toBeGreaterThanOrEqual(button.y + button.height);
  expect(panel.x).toBeGreaterThan(paper.x + paper.width / 2);
  expect(panel.x + panel.width).toBeLessThanOrEqual(1440);
  expect(panel.y + panel.height).toBeLessThanOrEqual(900);
  await expect(studio.getByRole('radiogroup', { name: 'Notebook theme' }).getByRole('radio')).toHaveCount(8);

  // Arrow keys move between the sections.
  await studio.getByRole('tab', { name: 'Theme', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(studio.getByRole('tab', { name: 'Pen', exact: true })).toBeFocused();
  await expect(studio.getByRole('radiogroup', { name: 'Pen instrument' })).toBeVisible();
  await studio.getByRole('radio', { name: /Murano Spiral/ }).click();
  await expect(stage(page)).toHaveAttribute('data-pen-model', 'glass');
  await studio.getByRole('tab', { name: 'Ink & Paper', exact: true }).click();
  await expect(studio.getByRole('radiogroup', { name: 'Ink color' })).toBeVisible();
  await expect(studio.getByRole('group', { name: 'Paper stock' })).toBeVisible();
  await expect(studio.getByRole('button', { name: 'Pen sound' })).toBeVisible();
  await studio.getByRole('tab', { name: 'Hand', exact: true }).click();
  await expect(studio.getByRole('radiogroup', { name: 'Handwriting font' })).toBeVisible();
  await expect(studio.getByRole('radiogroup', { name: 'Writing style' })).toBeVisible();
  await expect(studio.getByRole('group', { name: 'Pen nib weight' })).toBeVisible();
  // Choosing things leaves the Studio open and the paper where it was.
  await expect(studio).toBeVisible();
  expect(await stage(page).boundingBox()).toEqual(paper);

  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  // A click anywhere else puts it away, and so does its own close button.
  await toggle.click();
  await expect(studio).toBeVisible();
  await page.mouse.click(paper.x + 60, paper.y + 300);
  await expect(studio).toBeHidden();
  await toggle.click();
  await studio.getByRole('button', { name: 'Close Studio' }).click();
  await expect(studio).toBeHidden();
  expect(await stage(page).boundingBox()).toEqual(paper);
});

test('opens the Studio as a bottom sheet on compact screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  const paper = await stage(page).boundingBox();
  const studio = await openStudio(page);
  await expect(studio).toHaveCSS('opacity', '1');
  const panel = await studio.boundingBox();
  assert.ok(panel);
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(390);
  expect(panel.width).toBeGreaterThan(350);
  expect(panel.y + panel.height).toBeGreaterThan(760);
  expect(panel.y + panel.height).toBeLessThanOrEqual(780);
  // The top of the sheet stays visible above it.
  expect(panel.y).toBeGreaterThan(780 * 0.36);
  await studio.getByRole('radio', { name: /^Gothic/ }).click();
  await expect(stage(page)).toHaveAttribute('data-notebook-theme', 'gothic');
  await studio.getByRole('tab', { name: 'Ink & Paper', exact: true }).click();
  await studio.getByRole('button', { name: 'Grid', exact: true }).click();
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'grid');
  expect(await stage(page).boundingBox()).toEqual(paper);
  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
  await expect(studioToggle(page)).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('dresses the sheet, the desk and the export in the chosen notebook theme', async ({ page }) => {
  await page.goto('/');
  await title(page).fill('Themes');
  await editor(page).fill('One line of ink.');
  const desk = () => page.locator('.desk-surface').evaluate((element) => getComputedStyle(element).backgroundColor);
  const sheet = () => stage(page).evaluate((element) => getComputedStyle(element).backgroundColor);
  async function exportPng() {
    if (!(await page.getByRole('button', { name: 'Download PNG', exact: true }).isVisible())) await page.locator('summary').click();
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG', exact: true }).click(),
    ]);
    return readFile(await download.path());
  }
  await expect(stage(page)).toHaveAttribute('data-notebook-theme', 'modern');
  const [modernDesk, modernSheet, modernPng] = [await desk(), await sheet(), await exportPng()];

  const studio = await openStudio(page, 'Theme');
  const themes = studio.getByRole('radiogroup', { name: 'Notebook theme' });
  const looks = new Set([`${modernDesk}|${modernSheet}`]);
  for (const [name, id] of [['Renaissance', 'renaissance'], ['Bohemian', 'bohemian'], ['Bauhaus', 'bauhaus'],
    ['Retro', 'retro'], ['Art Deco', 'deco'], ['Zen', 'zen'], ['Gothic', 'gothic']]) {
    await themes.getByRole('radio', { name: new RegExp(`^${name}`) }).click();
    await expect(stage(page)).toHaveAttribute('data-notebook-theme', id);
    await expect.poll(sheet).not.toBe(modernSheet);
    looks.add(`${await desk()}|${await sheet()}`);
  }
  expect(looks.size).toBe(8);

  // A theme changes the look only; its matching pen, ink and script are one click away.
  await expect(stage(page)).toHaveAttribute('data-pen-model', 'meister');
  await studio.getByRole('button', { name: 'Match pen & ink' }).click();
  await expect(stage(page)).toHaveAttribute('data-pen-model', 'gothic');
  await expect(studio.getByRole('button', { name: 'Matched' })).toBeDisabled();
  await page.keyboard.press('Escape');

  const gothicPng = await exportPng();
  expect(gothicPng.subarray(1, 4).toString()).toBe('PNG');
  expect(gothicPng.equals(modernPng)).toBe(false);
  await saved(page);
  await page.reload();
  await expect(stage(page)).toHaveAttribute('data-notebook-theme', 'gothic');
  await expect(stage(page)).toHaveAttribute('data-pen-model', 'gothic');
  await expect(editor(page)).toHaveValue('One line of ink.');
});

test('turns a sheet saved as parchment into the Renaissance theme', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('scripta:note:v1')) {
      localStorage.setItem('scripta:note:v1', 'An older note.');
      localStorage.setItem('scripta:prefs:v3', JSON.stringify({ inkId: 'walnut', paperStyle: 'parchment', penModel: 'quill' }));
    }
  });
  await page.goto('/');
  await saved(page);
  await expect(editor(page)).toHaveValue('An older note.');
  await expect(stage(page)).toHaveAttribute('data-notebook-theme', 'renaissance');
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'blank');
  await expect(stage(page)).toHaveAttribute('data-pen-model', 'quill');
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
  const studio = await openStudio(page, 'Theme');
  await studio.getByRole('radio', { name: /^Retro/ }).click();
  await studio.getByRole('tab', { name: 'Ink & Paper', exact: true }).click();
  await studio.getByRole('button', { name: 'Dot', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
  await editor(page).fill('A different line.');

  await page.getByRole('button', { name: /^Original/ }).click();
  await expect(editor(page)).toHaveValue('A saved line.');
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'grid');
  await expect(stage(page)).toHaveAttribute('data-notebook-theme', 'modern');
  await page.getByRole('button', { name: /^Second/ }).click();
  await saved(page);
  await page.reload();
  await expect(title(page)).toHaveValue('Second');
  await expect(editor(page)).toHaveValue('A different line.');
  await expect(stage(page)).toHaveAttribute('data-paper-style', 'dot');
  await expect(stage(page)).toHaveAttribute('data-notebook-theme', 'retro');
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
  const studio = await openStudio(page, 'Ink & Paper');
  await studio.getByRole('radio', { name: /cobalt/i }).click();
  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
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
