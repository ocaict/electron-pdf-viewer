# AI Coding Agent Instructions for PDF Viewer

## Project Overview

This is an **Electron.js desktop application** that allows users to open and view PDF files. It's a lightweight PDF viewer using pdf.js library for rendering.

### Core Architecture

- **Main Process** ([app.js](../app.js)): Electron app lifecycle, window management
- **Renderer Process** ([index.js](../index.js)): Client-side PDF loading and canvas rendering
- **Preload Script** ([preload.js](../preload.js)): Security bridge between main and renderer process
- **UI** ([index.html](../index.html)): Simple HTML with file picker button and viewer container

## Key Technologies & Dependencies

- **Electron 30.x**: Desktop framework (devDependency)
- **pdf.js (pdfjs-dist 4.7.76)**: PDF rendering engine - handles document parsing and page rendering to canvas

## Critical Developer Workflows

### Running the Application

```bash
npm run dev
```

Starts Electron in development mode with the app fully functional.

## Essential Patterns & Architecture Decisions

### PDF Rendering Workflow

1. User clicks "Select PDF to view" button in [index.js](../index.js)
2. File picker dialog shows (Electron's `dialog.showOpenDialog`)
3. PDF file path is loaded via `pdfjsLib.getDocument(filePath)`
4. Only **first page is rendered** to a canvas element
5. Canvas is appended to `#viewer` div for display

### IPC & Security Model

- **Preload script** ([preload.js](../preload.js)) exposes safe IPC methods via `contextBridge.exposeInMainWorld()`
- **File operations** handled via IPC: `ipcRenderer.invoke("select-pdf")` in renderer calls `ipcMain.handle("select-pdf")` in main process
- **Context isolation** enabled for security (`contextIsolation: true`, `nodeIntegration: false`)
- File picker dialog uses Electron's `dialog.showOpenDialog` - standard safe API

### File Path Handling

- Uses CDN for pdf.js worker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`
- Worker path must be set before loading documents via `pdfjsLib.GlobalWorkerOptions.workerSrc`
- All HTML/CSS/JS files in root directory (flat structure)

## Important Gotchas & Constraints

### PDF.js Worker Configuration

The worker source is loaded from CDN for compatibility:

```javascript
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
```

This must be set **before** calling `pdfjsLib.getDocument()`.

### Limited Implementation

- **Only renders first page** of multi-page PDFs (see [index.js](../index.js) line 20: `pdf.getPage(1)`)
- Single canvas element - no multi-page navigation UI exists
- No PDF caching or optimization implemented

### Path Mismatches

**RESOLVED**: All files are in flat structure (root directory). App loads `index.html` from root, which references `styles.css` and `index.js` correctly.

## Common Patterns

### Error Handling

Uses promise `.catch()` for async operations (dialog, PDF loading). Keep this pattern consistent.

### DOM Manipulation

Direct `document.getElementById()` and `appendChild()` - no framework used. Keep minimal and clear.

## Testing & Debugging

- No automated tests configured
- Debug via Electron DevTools: Press Ctrl+Shift+I in running application
- Console errors appear in main process terminal where `npm run dev` started

## File Organization Notes

Files at root level: app.js, index.html, index.js, preload.js, styles.css, plus pdf.js libraries (minified bundles for distribution).
