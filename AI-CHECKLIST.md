# AI Implementation Checklist for ocaPDF

## MVP Features: Summarize, Q&A, Explain Selection

---

## Phase 1: Setup

- [x] Install `@google/genai` package
- [x] Create `.env` file for API key (`GEMINI_API_KEY`)
- [x] Add IPC handler in `src/main/app.js` for AI calls (keep key server-side)
- [x] Create `src/main/ai-service.js` for AI logic

---

## Phase 2: Text Extraction

- [x] Use PDF.js `getTextContent()` to extract all text from PDF
- [x] Create function to chunk text (500-1000 chars per chunk)
- [x] Store extracted text per page for quick access
- [x] Handle multi-page PDFs efficiently

---

## Phase 3: Basic AI Features

- [x] **Summarize** - Send full text to Gemini → return summary
- [x] **Q&A** - Send user question + relevant text chunks → return answer
- [ ] **Explain Selection** - Add right-click "Explain this" option

---

## Phase 4: UI Integration

- [x] Add "AI Assistant" tab in sidebar
- [x] Create chat-like interface for Q&A
- [x] Add "Summarize" button in toolbar
- [x] Show loading states during API calls
- [ ] Add API key input modal (first-time setup)

---

## Phase 5: Polish

- [ ] Handle rate limits gracefully (show retry message)
- [ ] Cache recent queries/results in localStorage
- [x] Add error handling for API failures
- [x] Add "Clear Chat" option
- [ ] Show token usage estimate

---

## Optional Enhancements (Post-MVP)

- [ ] Generate outline/TOC from PDF content
- [ ] Translate text to different languages
- [ ] Compare two documents
- [ ] Auto-detect form fields and suggest values