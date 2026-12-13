# Scripta

Scripta is a browser-based writing studio that turns typed notes into animated handwriting. Click or tap the sheet in **Paper** view and type to watch the pen write. Use **Text** for a plain-text editor, **Notes** to switch between notes, and the **Studio** sidebar to change stationery. Each note remembers its settings and the ink used for each passage.

Notes are saved in your browser’s IndexedDB library. The first launch imports the previous single note and its settings when available. The Export menu downloads a PNG, plain text, or a replay clip of up to 30 seconds. The browser determines whether replay recording is available and which video format it uses.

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
