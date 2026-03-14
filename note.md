# ocaPDF Project Roadmap

## 1. Core Viewer Features
- [x] **Thumbnail Sidebar**: Collapsible list for quick navigation.
- [x] **Text Search**: Full-text search with match-highlighting and result navigation.
- [x] **Table of Contents (Outlines)**: PDF bookmarks integration in the sidebar.
- [x] **PDF Text Layer**: Overlay for selectable/searchable text.
- [x] **Performance (Lazy Rendering)**: Virtualized page loading for smooth performance.
- [x] **Multi-Tab Support**: Open multiple PDFs in a tabbed interface.
- [x] **Two-Page View**: Side-by-side spreads for magazine-style reading.
- [x] **Annotations & Highlights**: Drag to highlight, add sticky notes, and drawing.
   

## 2. Native Desktop Aesthetic
- [x] **Professional Toolbar**: Compact, icon-based "ghost" design.
- [x] **IDE-Style Tabs**: Flat design with active indicators and hover-close.
- [x] **Status Bar**: Live file path, view mode, zoom, and page tracking.
- [x] **Custom Scrollbars**: 6px themed scrollbars for a premium feel.
- [x] **Themed Empty State**: Professional placeholders for when no document is open.
- [x] **Input Refinement**: Blue accent focus states and smooth transitions.
- [x] **Overflow-Free Viewing**: Perfect "Fit to Width" without horizontal slipping.

## 3. Advanced Persistence & System Integration
- [x] **Persistent Settings**: Auto-saves last page, zoom, mode, and open tabs.
- [x] **File Association**: Register as default handler for `.pdf` files.
- [x] **Drag-and-Drop**: Drop files anywhere to open instantly.
- [ ] **Print & Export**: Physical printing and "Save As" functionality.
- [ ] **DRM/Password Support**: Support for protected PDF files.

## 4. Pro-User Utilities
- [ ] **Tab Reordering & Detaching**: Drag tabs to reorder or pull into new windows.
- [ ] **Split View**: Compare two document parts side-by-side.
- [ ] **Precision Snapshot**: "Crop" area and copy as image to clipboard.
- [ ] **Smart Page Manipulation**: Reorder, delete, or merge pages via thumbnails.
- [ ] **Zoom-to-Region**: Drag a box to zoom into specific charts/text.
- [ ] **Local OCR**: On-the-fly text recognition for image-only PDFs.
- [ ] **Form Filling & Signatures**: Fill fields and add digital signatures.
- [ ] **Reading Progress Heatmap**: Visual activity tracking on the scrollbar.

## 5. Development & Polish
- [ ] **Theme Engine**: Switch between Light, Dark, Sepia, and High-Contrast.
- [ ] **Accessibility (A11y)**: Enhanced ARIA support and full screen-reader compliance.
- [ ] **Testing & CI**: Unit tests and GitHub Actions pipeline.
- [x] **DevTools Access**: Direct access for debugging via Help menu.


# Quick Notes

Recommended Annotation Enhancements
1. Color Customization ⭐ High Impact
Current: Highlights are always yellow, drawings are always red
Enhancement: Add color picker for highlights and drawings
Benefit: Users can categorize annotations by color (e.g., important=red, questions=blue, definitions=green)
2. Annotation Export/Import ⭐⭐ Very Valuable
Current: Annotations only stored in localStorage
Enhancement: Export annotations to JSON file, import from file
Benefit: Share annotations, backup, transfer between computers
3. Undo/Redo for Drawings ⭐ High Impact
Current: No way to undo a drawing stroke
Enhancement: Add undo/redo buttons for drawing tool
Benefit: Fix mistakes without clearing everything
4. Annotation List/Sidebar ⭐⭐ Very Valuable
Current: No overview of all annotations
Enhancement: Add third sidebar tab showing all annotations with page numbers
Benefit: Quick navigation to annotated sections, see all notes at once
5. Drawing Tool Improvements
Adjustable brush size
Eraser tool (remove specific strokes)
Different brush styles (marker, pen, highlighter)
6. Text Annotation ⭐ Moderate Impact
Current: Only sticky notes
Enhancement: Add text boxes that can be placed anywhere
Benefit: More flexible than sticky notes for longer comments
7. Keyboard Shortcuts for Annotation Tools
H = Highlight
D = Draw
N = Note
Esc = Deselect tool
8. Annotation Search
Search within note text
Filter annotations by type or color
9. Timestamps & Metadata
Show when annotation was created
Track last modified time
Optional author field for collaborative use
10. Shape Tools
Rectangle, circle, arrow tools

