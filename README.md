# Scripta

Scripta is a browser-based writing studio that turns typed notes into animated handwriting. Click or tap the sheet in **Paper** view and type to watch the pen write. Use **Text** for a plain-text editor and **Notes** to switch between notes. Each note remembers its own theme, pen and paper, and the ink used for each passage.

Notes are saved in your browser’s IndexedDB library. The first launch imports the previous single note and its settings when available. The Export menu downloads a PNG, plain text, or a replay clip of up to 30 seconds; the PNG and the clip include the notebook theme. The browser determines whether replay recording is available and which video format it uses.

## The Studio

The **Studio** button opens a popover under the toolbar (a bottom sheet on a phone). Press Esc or click elsewhere to close it. It has four tabs:

- **Theme**: the notebook's look. Modern, Gothic, Renaissance, Bohemian, Bauhaus, Retro, Art Deco or Zen. A theme sets the paper, its ornaments, the title lettering and the desk behind the sheet. **Match pen & ink** also switches to the pen, ink and script that suit the theme.
- **Pen**: eight instruments, from a swan quill and a twisted glass dip pen to a hex-barrelled drafting pencil.
- **Ink & Paper**: ink colour, ruling (ruled, guides, grid, dot or blank) and the pen sound.
- **Hand**: handwriting script, cadence, nib weight and writing pace.

The pen is drawn in 3D on a canvas, with no 3D library. Each pen is a set of profiles turned around its axis, projected with perspective and lit for the angle it is held at ([src/engine/pen3d.ts](src/engine/pen3d.ts), [src/engine/penModels3d.ts](src/engine/penModels3d.ts)). It rests the way a right hand holds it: nib on the line, barrel leaning back to the lower right. Themes are defined in [src/engine/themes.ts](src/engine/themes.ts) and their ornaments are drawn by [src/engine/themeArt.ts](src/engine/themeArt.ts).

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Run `npm run build` to produce a static site in `dist`.

## Checks

```sh
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```
