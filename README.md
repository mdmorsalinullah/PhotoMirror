# Photomirror Web Editor

A browser-based photo sizing, layout, background-removal, and print-export tool built with vanilla HTML, CSS, and JavaScript. Client-side only (no backend server required)—photos are processed locally in the browser rather than uploaded to a backend server, making it ready for zero-config deployment on Vercel or GitHub Pages.

## Features

- **Photo & Page Sizing**
  - Ready photo presets: Passport (`35×45 mm`, `2×2 in`), Stamp (`20×25 mm`), `4×6 in`, and `5×7 in`
  - Units: `in`, `cm`, `mm`, and `px`, with aspect-ratio lock, custom dimensions, **Fit**, **Fill**, **Center**, **Rotate**, and **Flip**
  - Multi-copy grid layout (1–100 copies per page, subject to available space)
  - Page presets: `A4`, `A3`, `A5`, `Letter`, `Photo 4×6`, `Photo 5×7`, `YouTube thumbnail`, `YouTube banner`, `Instagram post`, `Instagram portrait`, `Story / Reel`, `Facebook cover`, plus **Custom** sizes, portrait/landscape swap, background color/transparency, and DPI (`72–600`, default `300`)
- **Background Removal & Brush**
  - Client-side AI person segmentation via MediaPipe Tasks Vision (`efficientdet_lite0` + `selfie_segmenter`), with an automatic flood-fill **Edge tolerance** fallback for non-person or offline/failed AI loads
  - Optional backdrop color behind cutouts
  - Interactive canvas brush modes: **Move photo or text**, **Erase**, and **Restore erased parts** (single-copy mode)
- **Color Adjustments & Text**
  - Sliders for **Brightness**, **Contrast**, **Saturation**, and **Warmth** (`-100` to `100`)
  - Filters: **None**, **Black and white**, **Sepia**, and **Invert**
  - **Photo opacity**, **Border** (in mm) with color picker, and **Reset colors**
  - Draggable text overlay with font (`Arial`, `Times New Roman`, `Georgia`, `Courier New`, `Impact`), size, and color controls
- **Workflow & Export**
  - Drag-and-drop, clipboard paste, or file picker upload (`image/*`)
  - **Undo / Redo** history (up to 15 states, including `Ctrl/Cmd + Z` and `Ctrl/Cmd + Y`)
  - Export as **PNG**, **JPG** (attempts to embed DPI metadata in JFIF headers), or **PDF** (via jsPDF)
  - Light/dark theme support (`prefers-color-scheme`) and responsive layout[cite: 1, 2, 3]

## Project Structure

- `index.html` — Page layout, controls, and CDN script/font tags[cite: 3]
- `style.css` — Styling, responsive grid, dark mode, and stage/scan animations[cite: 2]
- `script.js` — Canvas rendering, image/brush processing, undo/redo stack, MediaPipe integration, and exports[cite: 1]

## Deploying on Vercel

1. Push `index.html`, `style.css`, `script.js`, and `README.md` to a GitHub repository.
2. In Vercel, select **Add New → Project** and import the repository.
3. Keep the default static settings (no build command or backend server needed) and click **Deploy**.[cite: 1, 2, 3]

## Running Locally

Because there is no build step, serve the folder with any static HTTP server (recommended over `file://` so ES module imports and browser APIs behave consistently):

```bash
python -m http.server 8080
