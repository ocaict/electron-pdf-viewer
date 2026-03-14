import * as pdfjsLib from "../../node_modules/pdfjs-dist/build/pdf.min.mjs";

// Configure pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "../../node_modules/pdfjs-dist/build/pdf.worker.min.mjs";

// State Management
let tabs = []; // { id, filePath, pdf, page, totalPages, scale, continuousMode, isTwoPageView, pageOrder, pageTextItems, searchMatches, currentSearchIndex }
let activeTabId = null;

// Helpers to get active tab state
const getActiveTab = () => tabs.find((t) => t.id === activeTabId);

// Temporarily keeping these as simple aliases/proxies for easier refactor
let currentPdf,
  currentPage,
  totalPages,
  scale,
  pageWidth,
  continuousMode,
  isTwoPageView,
  pageOrder,
  pageTextItems,
  searchMatches,
  currentSearchIndex;

function saveActiveTabState() {
  const tab = getActiveTab();
  if (tab) {
    tab.pdf = currentPdf;
    tab.currentPage = currentPage;
    tab.totalPages = totalPages;
    tab.scale = scale;
    tab.continuousMode = continuousMode;
    tab.isTwoPageView = isTwoPageView;
    tab.pageOrder = pageOrder;
    tab.pageTextItems = pageTextItems;
    tab.searchMatches = searchMatches;
    tab.currentSearchIndex = currentSearchIndex;
  }
}

// DOM elements
const selectBtn = document.getElementById("selectBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const resetZoomBtn = document.getElementById("resetZoomBtn");
const scaleSelect = document.getElementById("scaleSelect");
const pageInput = document.getElementById("pageInput");
const viewer = document.getElementById("viewer");
const sidebar = document.getElementById("sidebar");
const thumbnails = document.getElementById("thumbnails");
const toggleSidebar = document.getElementById("toggleSidebar");
const searchInput = document.getElementById("searchInput");
const searchPrev = document.getElementById("searchPrev");
const searchNext = document.getElementById("searchNext");

const outline = document.getElementById("outline");
const tabBar = document.getElementById("tabBar");
const debugContent = document.getElementById("debugContent");

// Annotation toolbar elements
const highlightBtn = document.getElementById("highlightBtn");
const drawBtn = document.getElementById("drawBtn");
const noteBtn = document.getElementById("noteBtn");
const clearAnnsBtn = document.getElementById("clearAnnsBtn");
const highlightColorPicker = document.getElementById("highlightColor");
const drawColorPicker = document.getElementById("drawColor");
const textBtn = document.getElementById("textBtn");
const textColorPicker = document.getElementById("textColor");
const undoDrawBtn = document.getElementById("undoDrawBtn");
const redoDrawBtn = document.getElementById("redoDrawBtn");
const annotationsList = document.getElementById("annotationsList");
const brushSizeSelect = document.getElementById("brushSize");
const penBtn = document.getElementById("penBtn");
const markerBtn = document.getElementById("markerBtn");
const highlighterBtn = document.getElementById("highlighterBtn");
const drawOptions = document.getElementById("drawOptions");
const eraserBtn = document.getElementById("eraserBtn");

// Annotation state
let activeAnnotationTool = null; // 'highlight', 'draw', 'note', 'text', or null
let annotationStore = {}; // { filePath: { highlights: [], drawings: [], notes: [], texts: [] } }
let selectedHighlightColor = "#ffff00";
let selectedDrawColor = "#ff0000";
let selectedTextColor = "#000000";
let selectedBrushSize = 2;
let selectedBrushStyle = "pen"; // 'pen', 'marker', 'highlighter'
let actionHistory = {}; // { filePath: { undoStack: [], redoStack: [] } }
const statusFilePath = document.getElementById("statusFilePath");
const statusMode = document.getElementById("statusMode");
const statusZoom = document.getElementById("statusZoom");
const statusPage = document.getElementById("statusPage");

// Toolbar Tab Switching logic
function switchToolbarTab(tabName) {
  // Update Tab Buttons
  document
    .querySelectorAll(".toolbar-tab")
    .forEach((btn) => btn.classList.remove("active"));
  const activeBtn = document.getElementById(`${tabName}TabBtn`);
  if (activeBtn) activeBtn.classList.add("active");

  // Update Toolbar Panes
  document
    .querySelectorAll(".toolbar-pane")
    .forEach((pane) => pane.classList.remove("active"));
  const activePane = document.getElementById(`${tabName}Toolbar`);
  if (activePane) activePane.classList.add("active");
}
window.switchToolbarTab = switchToolbarTab;

function syncStateWithActiveTab() {
  const tab = getActiveTab();
  if (tab) {
    currentPdf = tab.pdf;
    currentPage = tab.currentPage || 1;
    totalPages = tab.totalPages || 0;
    scale = tab.scale || 1;
    continuousMode = tab.continuousMode || false;
    isTwoPageView = tab.isTwoPageView || false;
    pageOrder = tab.pageOrder || [];
    pageTextItems = tab.pageTextItems || [];
    searchMatches = tab.searchMatches || [];
    currentSearchIndex = tab.currentSearchIndex || -1;

    // Update UI components
    const contStatus = document.getElementById("continuousStatus");
    if (contStatus) contStatus.textContent = continuousMode ? "On" : "Off";
    const twoStatus = document.getElementById("twoPageStatus");
    if (twoStatus) twoStatus.textContent = isTwoPageView ? "On" : "Off";

    if (scaleSelect) {
      scaleSelect.value = (scale * 100).toString();
      if (scaleSelect.value === "") scaleSelect.value = "100";
    }
    if (pageInput) {
      pageInput.max = totalPages;
      pageInput.value = currentPage;
    }

    if (statusFilePath)
      statusFilePath.textContent = tab.filePath || "No file open";
    if (statusMode) {
      statusMode.textContent = isTwoPageView
        ? "Two-Page"
        : continuousMode
          ? "Continuous"
          : "Single";
    }

    updatePageInfo();
    renderTabBar();
  } else {
    // Reset to empty state
    currentPdf = null;
    currentPage = 1;
    totalPages = 0;
    if (viewer)
      viewer.innerHTML = '<div class="empty-state">No PDF opened</div>';
    if (thumbnails) thumbnails.innerHTML = "";
    if (outline) outline.innerHTML = "";
    renderTabBar();
  }
}

function toggleTwoPageView() {
  closeMenus();
  const tab = getActiveTab();
  if (!tab) return;
  tab.isTwoPageView = !tab.isTwoPageView;
  syncStateWithActiveTab();
  renderPage();
  saveSettings();
}

// Menu functionality
function setupMenus() {
  const menuItems = document.querySelectorAll(".menu-item");
  menuItems.forEach((item) => {
    const label = item.querySelector(".menu-label");
    const dropdown = item.querySelector(".menu-dropdown");

    label.addEventListener("click", (e) => {
      e.stopPropagation();
      // Close other dropdowns
      document.querySelectorAll(".menu-dropdown").forEach((d) => {
        if (d !== dropdown) d.classList.remove("active");
      });
      dropdown.classList.toggle("active");
    });
  });

  // Close menus when clicking outside
  document.addEventListener("click", () => {
    document.querySelectorAll(".menu-dropdown").forEach((d) => {
      d.classList.remove("active");
    });
  });
}

// Open PDF
function openPDF() {
  closeMenus();
  selectBtn.click();
}

function clearHighlights() {
  // remove overlay elements
  document.querySelectorAll(".search-overlay").forEach((el) => el.remove());
  document
    .querySelectorAll(".search-selected")
    .forEach((el) => el.classList.remove("search-selected"));
  // remove matched marker from spans (if any)
  document
    .querySelectorAll(".textItem.search-matched")
    .forEach((s) => s.classList.remove("search-matched"));
  searchMatches = [];
  currentSearchIndex = -1;
  const resultsContainer = document.getElementById("searchResults");
  if (resultsContainer) {
    resultsContainer.innerHTML = "";
    resultsContainer.style.display = "none";
  }
}

function applySearchToPageSpans(pageIdx, query) {
  const spans = pageTextItems[pageIdx];
  if (!spans || !query) return;
  const q = query.toLowerCase();

  for (const span of spans) {
    if (!span.firstChild) continue;
    const full = span.textContent;
    const lower = full.toLowerCase();
    let idx = lower.indexOf(q);

    while (idx >= 0) {
      // Use Range API for accurate sub-string measurement
      const range = document.createRange();
      try {
        range.setStart(span.firstChild, idx);
        range.setEnd(span.firstChild, idx + q.length);

        const rect = range.getBoundingClientRect();
        const layerRect = span.parentElement.getBoundingClientRect();

        const left = rect.left - layerRect.left;
        const top = rect.top - layerRect.top;
        const width = rect.width;
        const height = rect.height;

        const hWidth = Math.max(width, 4);
        const overlay = document.createElement("div");
        overlay.className = "search-overlay";
        overlay.style.left = left + "px";
        overlay.style.top = top + "px";
        overlay.style.width = hWidth + "px";
        overlay.style.height = height + "px";
        span.parentElement.appendChild(overlay);

        const snippetStart = Math.max(0, idx - 30);
        const snippet = full.substring(
          snippetStart,
          Math.min(full.length, idx + q.length + 30),
        );

        searchMatches.push({
          pageIndex: pageIdx,
          span,
          overlay,
          snippet: snippet.replace(/\n/g, " "),
        });
        span.classList.add("search-matched");
      } catch (e) {
        console.warn("Failed to set range for match", e);
      }
      idx = lower.indexOf(q, idx + q.length);
    }
  }
}

function populateSearchResultsUI() {
  const resultsContainer = document.getElementById("searchResults");
  if (!resultsContainer) return;

  if (searchMatches.length === 0) {
    resultsContainer.innerHTML = "";
    resultsContainer.style.display = "none";
    return;
  }

  resultsContainer.style.display = "block";
  resultsContainer.innerHTML = "";
  const count = searchMatches.length;
  const header = document.createElement("div");
  header.className = "result-item";
  header.style.fontWeight = "700";
  header.textContent = `${count} match${count === 1 ? "" : "es"}`;
  resultsContainer.appendChild(header);

  searchMatches.forEach((m, i) => {
    const item = document.createElement("div");
    item.className = "result-item";
    item.dataset.index = i;
    const pageNum = document.createElement("span");
    pageNum.className = "result-page";
    pageNum.textContent = `Page ${pageOrder[m.pageIndex]}`;
    const snippet = document.createElement("span");
    snippet.className = "result-snippet";
    snippet.innerHTML = m.snippet.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    item.appendChild(pageNum);
    item.appendChild(snippet);
    item.addEventListener("click", () => {
      goToMatch(i);
      localStorage.setItem("lastSearchIndex", String(i));
    });
    resultsContainer.appendChild(item);
  });
}

function performSearch(query) {
  clearHighlights();
  if (!query || !currentPdf) return;
  const q = query.trim().toLowerCase();
  // persist query
  localStorage.setItem("lastSearchQuery", query);

  for (let p = 0; p < pageTextItems.length; p++) {
    applySearchToPageSpans(p, q);
  }

  populateSearchResultsUI();

  if (searchMatches.length > 0) {
    const lastIndex = parseInt(localStorage.getItem("lastSearchIndex"), 10);
    currentSearchIndex =
      !isNaN(lastIndex) && lastIndex >= 0 && lastIndex < searchMatches.length
        ? lastIndex
        : 0;
    goToMatch(currentSearchIndex);
  } else {
    currentSearchIndex = -1;
  }
}

function goToMatch(idx) {
  if (searchMatches.length === 0) return;
  if (idx < 0) idx = 0;
  if (idx >= searchMatches.length) idx = searchMatches.length - 1;
  // deselect previous
  if (currentSearchIndex >= 0 && searchMatches[currentSearchIndex]) {
    const prev = searchMatches[currentSearchIndex];
    prev.overlay?.classList.remove("search-selected");
  }
  currentSearchIndex = idx;
  const match = searchMatches[idx];
  // highlight selected overlay
  if (match.overlay) match.overlay.classList.add("search-selected");
  // scroll to the page wrapper for the match
  const wrappers = viewer.querySelectorAll(".page-wrapper");
  const wrapper = wrappers[match.pageIndex];
  if (wrapper) {
    wrapper.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  // persist index
  localStorage.setItem("lastSearchIndex", String(currentSearchIndex));
}

searchInput?.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    const v = searchInput.value || "";
    if (!v.trim()) {
      clearHighlights();
      localStorage.removeItem("lastSearchQuery");
      localStorage.removeItem("lastSearchIndex");
    } else {
      performSearch(v);
    }
  }
});

searchPrev?.addEventListener("click", () => {
  if (searchMatches.length === 0) return;
  const next =
    (currentSearchIndex - 1 + searchMatches.length) % searchMatches.length;
  goToMatch(next);
});

searchNext?.addEventListener("click", () => {
  if (searchMatches.length === 0) return;
  const next = (currentSearchIndex + 1) % searchMatches.length;
  goToMatch(next);
});

// Reactive clearing of search
searchInput?.addEventListener("input", () => {
  if (!searchInput.value.trim()) {
    clearHighlights();
    localStorage.removeItem("lastSearchQuery");
    localStorage.removeItem("lastSearchIndex");
  }
});

function toggleContinuousMode() {
  closeMenus();
  const tab = getActiveTab();
  if (!tab) return;
  tab.continuousMode = !tab.continuousMode;
  syncStateWithActiveTab();
  renderPage();
  saveSettings();
}

// Navigation helper functions used by keyboard/menu
function previousPage() {
  // prefer reusing button handler
  if (prevBtn) prevBtn.click();
}

function nextPage() {
  if (nextBtn) nextBtn.click();
}

function firstPage() {
  if (currentPage !== 1) {
    currentPage = 1;
    updatePageInfo();
    renderPage();
    pageInput.value = currentPage;
    saveSettings();
  }
}

function lastPage() {
  if (currentPage !== totalPages) {
    currentPage = totalPages;
    updatePageInfo();
    renderPage();
    pageInput.value = currentPage;
    saveSettings();
  }
}

// Modal functions
function showHelp() {
  closeMenus();
  document.getElementById("helpModal").classList.add("active");
}

function closeHelp() {
  document.getElementById("helpModal").classList.remove("active");
}

function showAbout() {
  closeMenus();
  document.getElementById("aboutModal").classList.add("active");
}

function closeAbout() {
  document.getElementById("aboutModal").classList.remove("active");
}

function showDebugSettings() {
  closeMenus();
  const debugContent = document.getElementById("debugContent");
  const settings = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    settings[key] = localStorage.getItem(key);
  }
  debugContent.textContent =
    JSON.stringify(settings, null, 2) || "No settings found";
  document.getElementById("debugModal").classList.add("active");
}

function closeDebugSettings() {
  document.getElementById("debugModal").classList.remove("active");
}

function clearAllSettings() {
  closeMenus();
  if (
    confirm(
      "Clear all saved settings (search, page, zoom, etc.)? This cannot be undone.",
    )
  ) {
    localStorage.clear();
    alert("All settings cleared.");
  }
}

function updateAllCursors() {
  document
    .querySelectorAll(".ink-canvas.active, .annotation-layer.active")
    .forEach((el) => {
      if (el.updateCursor) el.updateCursor();
    });
}

function closeApp() {
  window.close();
}

function minimizeWindow() {
  window.electronAPI.minimizeWindow();
}

function maximizeWindow() {
  window.electronAPI.maximizeWindow();
}

function closeWindow() {
  window.electronAPI.closeWindow();
}

function toggleDevTools() {
  window.electronAPI.toggleDevTools();
}

// Load PDF function
async function loadPDF(filePath) {
  if (!filePath) return;

  // Check if already open
  const existingTab = tabs.find((t) => t.filePath === filePath);
  if (existingTab) {
    switchTab(existingTab.id);
    return;
  }

  try {
    const pdf = await pdfjsLib.getDocument(filePath).promise;
    const tabId = Date.now().toString();
    const newTab = {
      id: tabId,
      filePath: filePath,
      fileName: filePath.split(/[\\/]/).pop(),
      pdf: pdf,
      totalPages: pdf.numPages,
      currentPage: 1,
      scale: 1,
      continuousMode: false,
      isTwoPageView: false,
      pageOrder: Array.from({ length: pdf.numPages }, (_, i) => i + 1),
      pageTextItems: [],
      searchMatches: [],
      currentSearchIndex: -1,
    };

    tabs.push(newTab);
    activeTabId = tabId;

    syncStateWithActiveTab();
    generateThumbnails();
    generateOutline();
    await renderPage();
    initAnnotationStore();
    saveSettings();
  } catch (err) {
    console.error("Error loading PDF:", err);
    alert("Error loading PDF: " + err.message);
    return false;
  }
}

function renderTabBar() {
  if (!tabBar) return;
  tabBar.innerHTML = "";
  tabs.forEach((tab) => {
    const tabEl = document.createElement("div");
    tabEl.className = `tab ${tab.id === activeTabId ? "active" : ""}`;
    tabEl.onclick = () => switchTab(tab.id);

    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.fileName;
    tabEl.appendChild(title);

    const closeBtn = document.createElement("span");
    closeBtn.className = "tab-close";
    closeBtn.textContent = "×";
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      closeTab(tab.id);
    };
    tabEl.appendChild(closeBtn);

    tabBar.appendChild(tabEl);
  });
}

function switchTab(tabId) {
  if (tabId === activeTabId) return;
  saveActiveTabState();
  activeTabId = tabId;
  syncStateWithActiveTab();
  initAnnotationStore();
  generateThumbnails();
  generateOutline();
  renderPage();
  saveSettings();
}

function closeTab(tabId) {
  const index = tabs.findIndex((t) => t.id === tabId);
  if (index === -1) return;

  tabs.splice(index, 1);
  if (activeTabId === tabId) {
    if (tabs.length > 0) {
      activeTabId = tabs[Math.max(0, index - 1)].id;
    } else {
      activeTabId = null;
    }
  }
  syncStateWithActiveTab();
  if (activeTabId) {
    generateThumbnails();
    generateOutline();
    renderPage();
  }
  saveSettings();
}

// Select PDF file
selectBtn.addEventListener("click", async () => {
  try {
    const filePath = await window.electronAPI.selectPDF();
    if (filePath) {
      await loadPDF(filePath);
    }
  } catch (err) {
    console.error("Error selecting PDF:", err);
  }
});

// Render current page
async function renderPage() {
  if (!currentPdf) return;

  try {
    viewer.innerHTML = "";

    if (continuousMode) {
      // Optimize continuous mode rendering
      // Fix highlight visibility on lazy-loaded pages
      // [x] Improve search UI and reactivity [x]
      //     [x] Clear results when input is empty (reactive)
      //     [x] Fix toolbar layout expansion from search results
      const options = {
        root: viewer.parentElement,
        rootMargin: "200% 0px", // Render pages ahead
        threshold: 0,
      };

      const observer = new IntersectionObserver((entries) => {
        entries.forEach(async (entry) => {
          if (entry.isIntersecting) {
            const wrapper = entry.target;
            if (wrapper.dataset.rendered === "true") return;
            wrapper.dataset.rendered = "true";

            const pageNum = parseInt(wrapper.dataset.pageNum);
            const visibleIdx = parseInt(wrapper.dataset.visibleIdx);
            const page = await currentPdf.getPage(pageNum);

            // Re-calculate viewport to match current zoom
            let viewport;
            if (scaleSelect.value === "page-fit") {
              const containerWidth =
                viewer.parentElement.clientWidth / (isTwoPageView ? 2 : 1) - 60;
              const containerHeight = viewer.parentElement.clientHeight - 60;
              const pageAspect =
                page.getViewport({ scale: 1 }).width /
                page.getViewport({ scale: 1 }).height;
              const containerAspect = containerWidth / containerHeight;
              scale =
                pageAspect > containerAspect
                  ? containerWidth / page.getViewport({ scale: 1 }).width
                  : containerHeight / page.getViewport({ scale: 1 }).height;
              viewport = page.getViewport({ scale });
            } else if (scaleSelect.value === "page-width") {
              const containerWidth =
                viewer.parentElement.clientWidth / (isTwoPageView ? 2 : 1) - 60;
              scale = containerWidth / page.getViewport({ scale: 1 }).width;
              viewport = page.getViewport({ scale });
            } else {
              scale = parseFloat(scaleSelect.value) / 100;
              viewport = page.getViewport({ scale });
            }

            const canvas = wrapper.querySelector("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const context = canvas.getContext("2d");

            await page.render({ canvasContext: context, viewport }).promise;

            const textLayer = wrapper.querySelector(".textLayer");
            try {
              const textContent = await page.getTextContent({
                normalizeWhitespace: true,
              });
              if (!pageTextItems[visibleIdx]) pageTextItems[visibleIdx] = [];
              textContent.items.forEach((item) => {
                const span = document.createElement("span");
                span.className = "textItem";
                span.textContent = item.str || "";

                const transform = item.transform;
                const tx = transform[4];
                const ty = transform[5];
                const w = item.width || 0;
                const h = textContent.height || 10;

                const rect = viewport.convertToViewportRectangle([
                  tx,
                  ty,
                  tx + w,
                  ty + h,
                ]);
                const left = Math.min(rect[0], rect[2]);
                const top = Math.min(rect[1], rect[3]);
                const widthPx = Math.abs(rect[2] - rect[0]);
                const heightPx = Math.abs(rect[3] - rect[1]);

                span.style.left = left + "px";
                span.style.top = top + "px";
                span.style.width = widthPx + "px";
                span.style.height = heightPx + "px";

                textLayer.appendChild(span);
                pageTextItems[visibleIdx].push(span);
              });

              // Apply highlights if search is active
              const currentQuery = searchInput.value;
              if (currentQuery && currentQuery.trim()) {
                applySearchToPageSpans(
                  visibleIdx,
                  currentQuery.trim().toLowerCase(),
                );
              }
            } catch (e) {
              console.warn("Text layer build failed", pageNum, e);
            }
          }
        });
      }, options);

      // Create placeholders
      for (let i = 0; i < pageOrder.length; i += isTwoPageView ? 2 : 1) {
        const spreadContainer = document.createElement("div");
        spreadContainer.className = isTwoPageView
          ? "two-page-spread"
          : "single-page-spread";
        if (!isTwoPageView) {
          spreadContainer.style.display = "flex";
          spreadContainer.style.flexDirection = "column";
          spreadContainer.style.alignItems = "center";
        }

        const createPage = async (idx) => {
          if (idx >= pageOrder.length) return null;
          const pageNum = pageOrder[idx];
          const page = await currentPdf.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          let currentScale = 1;

          if (scaleSelect.value === "page-fit") {
            const containerWidth =
              viewer.parentElement.clientWidth / (isTwoPageView ? 2 : 1) - 40;
            const containerHeight = viewer.parentElement.clientHeight - 40;
            const pageAspect = baseViewport.width / baseViewport.height;
            currentScale =
              pageAspect > containerWidth / containerHeight
                ? containerWidth / baseViewport.width
                : containerHeight / baseViewport.height;
          } else if (scaleSelect.value === "page-width") {
            const containerWidth =
              viewer.parentElement.clientWidth / (isTwoPageView ? 2 : 1) - 40;
            currentScale = containerWidth / baseViewport.width;
          } else {
            currentScale = parseFloat(scaleSelect.value) / 100;
          }

          const wrapper = document.createElement("div");
          wrapper.className = "page-wrapper";
          wrapper.dataset.pageNum = pageNum;
          wrapper.dataset.visibleIdx = idx;
          wrapper.style.width = baseViewport.width * currentScale + "px";
          wrapper.style.height = baseViewport.height * currentScale + "px";
          wrapper.style.margin = isTwoPageView ? "0" : "10px auto";
          wrapper.style.background = "white";

          const canvas = document.createElement("canvas");
          wrapper.appendChild(canvas);

          const textLayer = document.createElement("div");
          textLayer.className = "textLayer";
          wrapper.appendChild(textLayer);

          observer.observe(wrapper);
          return wrapper;
        };

        const page1 = await createPage(i);
        if (page1) spreadContainer.appendChild(page1);

        if (isTwoPageView) {
          const page2 = await createPage(i + 1);
          if (page2) spreadContainer.appendChild(page2);
        }

        viewer.appendChild(spreadContainer);
      }
    } else {
      // Render single/spread row
      const spreadContainer = document.createElement("div");
      spreadContainer.className = isTwoPageView ? "two-page-spread" : "";
      viewer.appendChild(spreadContainer);

      const renderSinglePage = async (pageNum, visibleIdx) => {
        const page = await currentPdf.getPage(pageNum);
        let viewport;
        if (scaleSelect.value === "page-fit") {
          const containerWidth =
            viewer.parentElement.clientWidth / (isTwoPageView ? 2 : 1) - 60;
          const containerHeight = viewer.parentElement.clientHeight - 60;
          const pageAspect =
            page.getViewport({ scale: 1 }).width /
            page.getViewport({ scale: 1 }).height;
          const containerAspect = containerWidth / containerHeight;
          scale =
            pageAspect > containerAspect
              ? containerWidth / page.getViewport({ scale: 1 }).width
              : containerHeight / page.getViewport({ scale: 1 }).height;
          viewport = page.getViewport({ scale });
        } else if (scaleSelect.value === "page-width") {
          const containerWidth =
            viewer.parentElement.clientWidth / (isTwoPageView ? 2 : 1) - 60;
          scale = containerWidth / page.getViewport({ scale: 1 }).width;
          viewport = page.getViewport({ scale });
        } else {
          scale = parseFloat(scaleSelect.value) / 100;
          viewport = page.getViewport({ scale });
        }

        const wrapper = document.createElement("div");
        wrapper.className = "page-wrapper";
        wrapper.dataset.page = pageNum;
        wrapper.style.margin = isTwoPageView ? "0" : "10px auto";

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        wrapper.appendChild(canvas);

        const textLayer = document.createElement("div");
        textLayer.className = "textLayer";
        wrapper.appendChild(textLayer);
        spreadContainer.appendChild(wrapper);

        await page.render({ canvasContext: context, viewport }).promise;

        try {
          const textContent = await page.getTextContent();
          if (!pageTextItems[visibleIdx]) pageTextItems[visibleIdx] = [];
          textContent.items.forEach((item) => {
            const span = document.createElement("span");
            span.className = "textItem";
            span.textContent = item.str || "";
            const [tx, ty, tw, th] = [
              item.transform[4],
              item.transform[5],
              item.width || 0,
              textContent.height || 10,
            ];
            const rect = viewport.convertToViewportRectangle([
              tx,
              ty,
              tx + tw,
              ty + th,
            ]);
            span.style.left = Math.min(rect[0], rect[2]) + "px";
            span.style.top = Math.min(rect[1], rect[3]) + "px";
            span.style.width = Math.abs(rect[2] - rect[0]) + "px";
            span.style.height = Math.abs(rect[3] - rect[1]) + "px";
            textLayer.appendChild(span);
            pageTextItems[visibleIdx].push(span);
          });
          const query = searchInput.value;
          if (query && query.trim())
            applySearchToPageSpans(visibleIdx, query.trim().toLowerCase());
        } catch (e) {}
      };

      await renderSinglePage(pageOrder[currentPage - 1], currentPage - 1);
      if (isTwoPageView && currentPage < totalPages) {
        await renderSinglePage(pageOrder[currentPage], currentPage);
      }
    }
    updateButtonStates();
  } catch (err) {
    console.error("Error rendering page:", err);
  }

  // Update annotation layers after pages are rendered
  setTimeout(() => updateAnnotationLayers(), 100);
}

// Update page counter during scroll in continuous mode
function updatePageOnScroll() {
  if (!continuousMode || !currentPdf) return;

  const canvases = viewer.querySelectorAll("canvas");
  if (canvases.length === 0) return;

  const viewerRect = viewer.parentElement.getBoundingClientRect();
  const viewerCenter = viewerRect.top + viewerRect.height / 2;

  let closestPage = 1;
  let closestDistance = Infinity;

  canvases.forEach((canvas, index) => {
    const canvasRect = canvas.getBoundingClientRect();
    const canvasCenter = canvasRect.top + canvasRect.height / 2;
    const distance = Math.abs(viewerCenter - canvasCenter);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestPage = index + 1; // position in the visible order
    }
  });

  if (closestPage !== currentPage) {
    currentPage = closestPage;
    updatePageInfo();
    pageInput.value = currentPage;
    saveSettings();
  }
}

// Generate thumbnail images and wire dragging/reorder
async function generateThumbnails() {
  if (!currentPdf) return;
  thumbnails.innerHTML = "";

  for (let i = 0; i < pageOrder.length; i++) {
    const pageNum = pageOrder[i];
    try {
      const page = await currentPdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const targetWidth = 120;
      const scaleThumb = targetWidth / viewport.width;
      const thumbViewport = page.getViewport({ scale: scaleThumb });

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = Math.round(thumbViewport.width);
      canvas.height = Math.round(thumbViewport.height);
      await page.render({ canvasContext: ctx, viewport: thumbViewport })
        .promise;

      const wrapper = document.createElement("div");
      wrapper.className = "thumb";
      wrapper.draggable = true;
      wrapper.dataset.page = pageNum;
      canvas.className = "thumb-canvas";
      wrapper.appendChild(canvas);

      // click => navigate/scroll
      wrapper.addEventListener("click", () => {
        navigateToPage(pageNum);
      });

      // drag handlers for reorder
      wrapper.addEventListener("dragstart", (ev) => {
        ev.dataTransfer.setData("text/plain", pageNum.toString());
        wrapper.classList.add("dragging");
      });
      wrapper.addEventListener("dragend", () =>
        wrapper.classList.remove("dragging"),
      );

      wrapper.addEventListener("dragover", (ev) => {
        ev.preventDefault();
      });

      wrapper.addEventListener("drop", (ev) => {
        ev.preventDefault();
        const dragged = ev.dataTransfer.getData("text/plain");
        const draggedNode = thumbnails.querySelector(
          `[data-page='${dragged}']`,
        );
        if (!draggedNode) return;
        // insert before target
        thumbnails.insertBefore(draggedNode, wrapper);
        updatePageOrderFromDOM();
        renderPage();
      });

      thumbnails.appendChild(wrapper);
    } catch (err) {
      console.error("Thumbnail error for page", pageNum, err);
    }
  }
}

function updatePageOrderFromDOM() {
  pageOrder = Array.from(thumbnails.children).map((c) =>
    parseInt(c.dataset.page, 10),
  );
}

// toggle sidebar
if (toggleSidebar) {
  toggleSidebar.addEventListener("click", () => {
    sidebar.classList.toggle("collapsed");
  });
}

function switchSidebarTab(tab) {
  const thumbTab = document.getElementById("thumbTab");
  const outlineTab = document.getElementById("outlineTab");
  const annotationsTab = document.getElementById("annotationsTab");
  const aiTab = document.getElementById("aiTab");
  const thumbnailsDiv = document.getElementById("thumbnails");
  const outlineDiv = document.getElementById("outline");
  const annotationsListDiv = document.getElementById("annotationsList");
  const aiPanel = document.getElementById("aiPanel");

  // Remove active from all tabs
  thumbTab?.classList.remove("active");
  outlineTab?.classList.remove("active");
  annotationsTab?.classList.remove("active");
  aiTab?.classList.remove("active");

  // Hide all content
  if (thumbnailsDiv) thumbnailsDiv.style.display = "none";
  if (outlineDiv) outlineDiv.style.display = "none";
  if (annotationsListDiv) annotationsListDiv.style.display = "none";
  if (aiPanel) aiPanel.style.display = "none";

  // Show selected tab
  if (tab === "thumbnails") {
    if (thumbTab) thumbTab.classList.add("active");
    if (thumbnailsDiv) thumbnailsDiv.style.display = "flex";
  } else if (tab === "outline") {
    if (outlineTab) outlineTab.classList.add("active");
    if (outlineDiv) outlineDiv.style.display = "flex";
  } else if (tab === "annotations") {
    if (annotationsTab) annotationsTab.classList.add("active");
    if (annotationsListDiv) annotationsListDiv.style.display = "flex";
    generateAnnotationsList();
  } else if (tab === "ai") {
    if (aiTab) aiTab.classList.add("active");
    if (aiPanel) aiPanel.style.display = "flex";
  }
}

async function generateOutline() {
  if (!currentPdf) return;
  outline.innerHTML = "";

  try {
    const pdfOutline = await currentPdf.getOutline();
    if (!pdfOutline || pdfOutline.length === 0) {
      outline.innerHTML = '<div class="no-outline">No outline available</div>';
      return;
    }

    const renderItems = (items, container, depth = 0) => {
      items.forEach(async (item) => {
        const div = document.createElement("div");
        div.className = "outline-item";
        div.style.paddingLeft = `${depth * 15 + 8}px`;
        div.textContent = item.title;

        div.onclick = async () => {
          if (item.dest) {
            let dest = item.dest;
            if (typeof dest === "string") {
              dest = await currentPdf.getDestination(dest);
            }
            if (dest) {
              const pageIdx = await currentPdf.getPageIndex(dest[0]);
              navigateToPage(pageIdx + 1);
            }
          }
        };

        container.appendChild(div);
        if (item.items && item.items.length > 0) {
          renderItems(item.items, container, depth + 1);
        }
      });
    };

    renderItems(pdfOutline, outline);
  } catch (err) {
    console.error("Error generating outline:", err);
    outline.innerHTML = '<div class="no-outline">Error loading outline</div>';
  }
}

function navigateToPage(pageNum) {
  // pageNum is the 1-based page number from the PDF
  const idx = pageOrder.indexOf(pageNum);

  if (idx === -1) return;

  if (continuousMode) {
    const wrappers = viewer.querySelectorAll(".page-wrapper");
    if (wrappers && wrappers[idx]) {
      wrappers[idx].scrollIntoView({ behavior: "smooth", block: "start" });
      currentPage = idx + 1;
      updatePageInfo();
      pageInput.value = currentPage;
    }
  } else {
    currentPage = idx + 1;
    updatePageInfo();
    renderPage();
    pageInput.value = currentPage;
  }
  saveSettings();
}

// Utility to find virtual current page from index
function pageIdxToVirtual(idx) {
  return idx + 1; // Basic for now, matches existing logic
}

// Update page info display
function updatePageInfo() {
  document.getElementById("currentPage").textContent = currentPage;
  document.getElementById("totalPages").textContent = totalPages;

  if (statusPage) statusPage.textContent = `${currentPage} / ${totalPages}`;
  if (statusZoom) statusZoom.textContent = `${Math.round(scale * 100)}%`;
}

// Update button states
function updateButtonStates() {
  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
}

// Navigation
prevBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    const step = isTwoPageView ? 2 : 1;
    navigateToPage(Math.max(1, currentPage - step));
  }
});

nextBtn.addEventListener("click", () => {
  if (currentPage < totalPages) {
    const step = isTwoPageView ? 2 : 1;
    navigateToPage(Math.min(totalPages, currentPage + step));
  }
});

// Go to specific page
pageInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    const page = parseInt(pageInput.value);
    if (page >= 1 && page <= totalPages) {
      navigateToPage(page);
    }
  }
});

// Zoom controls
function zoomIn() {
  closeMenus();
  // increase scale select value then render
  scaleSelect.value = Math.min(
    200,
    (parseFloat(scaleSelect.value) || 100) + 25,
  ).toString();
  renderPage();
}

function zoomOut() {
  closeMenus();
  scaleSelect.value = Math.max(
    25,
    (parseFloat(scaleSelect.value) || 100) - 25,
  ).toString();
  renderPage();
}

function resetZoom() {
  closeMenus();
  scaleSelect.value = "100";
  renderPage();
}

function fitPage() {
  closeMenus();
  scaleSelect.value = "page-fit";
  renderPage();
}

function fitWidth() {
  closeMenus();
  scaleSelect.value = "page-width";
  renderPage();
}

zoomInBtn.addEventListener("click", () => {
  scaleSelect.value = Math.min(
    200,
    (parseFloat(scaleSelect.value) || 100) + 25,
  ).toString();
  renderPage();
});

zoomOutBtn.addEventListener("click", () => {
  scaleSelect.value = Math.max(
    25,
    (parseFloat(scaleSelect.value) || 100) - 25,
  ).toString();
  renderPage();
});

resetZoomBtn.addEventListener("click", () => {
  scaleSelect.value = "100";
  renderPage();
});

// Scale select change
scaleSelect.addEventListener("change", () => {
  renderPage();
  saveSettings();
});

// Scroll event listener for continuous mode
viewer.parentElement.addEventListener("scroll", updatePageOnScroll);

// --- Search / highlight ---

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (!currentPdf) return;

  const isCtrl = e.ctrlKey || e.metaKey;

  if (isCtrl && e.key === "o") {
    e.preventDefault();
    openPDF();
  } else if (isCtrl && (e.key === "+" || e.key === "=")) {
    e.preventDefault();
    zoomIn();
  } else if (isCtrl && e.key === "-") {
    e.preventDefault();
    zoomOut();
  } else if (isCtrl && e.key === "0") {
    e.preventDefault();
    resetZoom();
  } else if (e.key === "ArrowLeft") {
    previousPage();
  } else if (e.key === "ArrowRight") {
    nextPage();
  } else if (e.key === "Home") {
    e.preventDefault();
    firstPage();
  } else if (e.key === "End") {
    e.preventDefault();
  } else if (isCtrl && e.key.toLowerCase() === "p") {
    e.preventDefault();
    printPDF();
  } else if (isCtrl && e.shiftKey && e.key.toLowerCase() === "s") {
    e.preventDefault();
    savePDFAs();
  } else if (isCtrl && e.shiftKey && e.key.toLowerCase() === "a") {
    e.preventDefault();
    toggleAISidebar();
  }

  // Annotation Tool shortcuts (ignore if in input/textarea, except for Escape)
  if (
    (document.activeElement.tagName === "INPUT" ||
      document.activeElement.tagName === "TEXTAREA") &&
    e.key !== "Escape"
  )
    return;

  if (e.key.toLowerCase() === "h") {
    activateAnnotationTool("highlight");
  } else if (e.key.toLowerCase() === "d") {
    activateAnnotationTool("draw");
  } else if (e.key.toLowerCase() === "n") {
    activateAnnotationTool("note");
  } else if (e.key.toLowerCase() === "t") {
    activateAnnotationTool("text");
  } else if (e.key === "Escape") {
    if (activeAnnotationTool) {
      activateAnnotationTool(activeAnnotationTool); // Toggles off
    }
  }
});

// --- Settings persistence ---
function saveSettings() {
  saveActiveTabState();
  const tabsToSave = tabs.map((t) => ({
    filePath: t.filePath,
    currentPage: t.currentPage,
    scale: t.scale,
    continuousMode: t.continuousMode,
    isTwoPageView: t.isTwoPageView,
  }));
  localStorage.setItem("openTabs", JSON.stringify(tabsToSave));
  localStorage.setItem("activeTabId", activeTabId);
}

async function restoreSettings() {
  const savedTabs = localStorage.getItem("openTabs");
  const savedActiveId = localStorage.getItem("activeTabId");

  if (savedTabs) {
    const parsedTabs = JSON.parse(savedTabs);
    for (const savedTab of parsedTabs) {
      try {
        const pdf = await pdfjsLib.getDocument(savedTab.filePath).promise;
        const tabId =
          Date.now().toString() + Math.random().toString(36).substr(2, 5);
        const newTab = {
          id: tabId,
          filePath: savedTab.filePath,
          fileName: savedTab.filePath.split(/[\\/]/).pop(),
          pdf: pdf,
          totalPages: pdf.numPages,
          currentPage: savedTab.currentPage || 1,
          scale: savedTab.scale || 1,
          continuousMode: savedTab.continuousMode || false,
          isTwoPageView: savedTab.isTwoPageView || false,
          pageOrder: Array.from({ length: pdf.numPages }, (_, i) => i + 1),
          pageTextItems: [],
          searchMatches: [],
          currentSearchIndex: -1,
        };
        tabs.push(newTab);
        if (savedTab.filePath === savedActiveId) {
          // Fallback for old activeTabId being path
          activeTabId = tabId;
        }
      } catch (err) {
        console.error("Error restoring tab:", savedTab.filePath, err);
      }
    }

    // Set active tab
    if (savedActiveId && !activeTabId) {
      const found = tabs.find(
        (t) => t.id === savedActiveId || t.filePath === savedActiveId,
      );
      if (found) activeTabId = found.id;
    }
    if (!activeTabId && tabs.length > 0) activeTabId = tabs[0].id;

    syncStateWithActiveTab();
    if (activeTabId) {
      initAnnotationStore();
      generateThumbnails();
      generateOutline();
      renderPage();
    }
  }
}

// ============================================
// AI ASSISTANT
// ============================================

let aiExtractedText = {};
let aiChatHistory = [];
let aiPanelInitialized = false;

async function extractAllText() {
  if (!currentPdf) return "";

  const textParts = [];
  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await currentPdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(" ");
      textParts.push(pageText);
      aiExtractedText[i] = pageText;
    } catch (err) {
      console.warn(`Failed to extract text from page ${i}:`, err);
    }
  }
  return textParts.join("\n\n");
}

async function checkAIKey() {
  try {
    return await window.electronAPI.checkAIKey();
  } catch (err) {
    console.error("Failed to check AI key:", err);
    return false;
  }
}

async function summarizePDF() {
  const aiOutput = document.getElementById("aiOutput");
  if (!aiOutput) return;

  const hasKey = await checkAIKey();
  if (!hasKey) {
    aiOutput.innerHTML =
      '<div class="ai-error">API key not configured. Add GEMINI_API_KEY to .env file.</div>';
    return;
  }

  if (!currentPdf) {
    aiOutput.innerHTML = '<div class="ai-error">No PDF loaded</div>';
    return;
  }

  aiOutput.innerHTML =
    '<div class="ai-loading">Extracting text and generating summary...</div>';

  try {
    const fullText = await extractAllText();
    if (!fullText.trim()) {
      aiOutput.innerHTML = '<div class="ai-error">No text found in PDF</div>';
      return;
    }

    const result = await window.electronAPI.aiSummarize(fullText);
    if (result.success) {
      aiOutput.innerHTML = `<div class="ai-summary"><h3>Summary</h3><p>${result.result.replace(/\n/g, "<br>")}</p></div>`;
    } else {
      aiOutput.innerHTML = `<div class="ai-error">Error: ${result.error}</div>`;
    }
  } catch (err) {
    aiOutput.innerHTML = `<div class="ai-error">Error: ${err.message}</div>`;
  }
}

async function askAIQuestion() {
  const aiInput = document.getElementById("aiQuestionInput");
  const aiOutput = document.getElementById("aiOutput");
  if (!aiInput || !aiOutput) return;

  const question = aiInput.value.trim();
  if (!question) return;

  const hasKey = await checkAIKey();
  if (!hasKey) {
    aiOutput.innerHTML =
      '<div class="ai-error">API key not configured. Add GEMINI_API_KEY to .env file.</div>';
    return;
  }

  if (!currentPdf) {
    aiOutput.innerHTML = '<div class="ai-error">No PDF loaded</div>';
    return;
  }

  aiChatHistory.push({ role: "user", content: question });
  renderAIChat();

  aiOutput.innerHTML = '<div class="ai-loading">Thinking...</div>';

  try {
    const fullText = await extractAllText();
    const result = await window.electronAPI.aiAsk(fullText, question);

    if (result.success) {
      aiChatHistory.push({ role: "assistant", content: result.result });
      renderAIChat();
    } else {
      aiOutput.innerHTML = `<div class="ai-error">Error: ${result.error}</div>`;
    }
  } catch (err) {
    aiOutput.innerHTML = `<div class="ai-error">Error: ${err.message}</div>`;
  }

  aiInput.value = "";
}

function renderAIChat() {
  const aiOutput = document.getElementById("aiOutput");
  if (!aiOutput) return;

  let html = '<div class="ai-chat-messages">';
  for (const msg of aiChatHistory) {
    html += `<div class="ai-message ${msg.role}">
      <div class="ai-message-content">${msg.content.replace(/\n/g, "<br>")}</div>
    </div>`;
  }
  html += "</div>";
  aiOutput.innerHTML = html;

  aiOutput.scrollTop = aiOutput.scrollHeight;
}

function clearAIChat() {
  aiChatHistory = [];
  const aiOutput = document.getElementById("aiOutput");
  if (aiOutput)
    aiOutput.innerHTML =
      '<div class="ai-placeholder">Ask questions about this PDF or click Summarize</div>';
}

function toggleAISidebar() {
  const aiSidebar = document.getElementById("aiSidebar");
  const appBody = document.querySelector(".app-body");

  if (aiSidebar && appBody) {
    aiSidebar.classList.toggle("open");
    appBody.classList.toggle("ai-sidebar-open");
  }
}

// Generate annotations list for sidebar
function generateAnnotationsList() {
  const annotationsList = document.getElementById("annotationsList");
  if (!annotationsList) return;

  const tab = getActiveTab();
  if (!tab || !tab.filePath) {
    annotationsList.innerHTML =
      '<div class="no-annotations">No document open</div>';
    return;
  }

  const data = annotationStore[tab.filePath];
  if (
    !data ||
    (data.highlights.length === 0 &&
      data.drawings.length === 0 &&
      data.notes.length === 0 &&
      (!data.texts || data.texts.length === 0))
  ) {
    annotationsList.innerHTML =
      '<div class="no-annotations">No annotations yet</div>';
    return;
  }

  annotationsList.innerHTML = "";
  const allAnnotations = [];

  // Collect all annotations with type
  data.highlights.forEach((h) =>
    allAnnotations.push({ type: "highlight", data: h, page: h.page }),
  );
  data.drawings.forEach((d) =>
    allAnnotations.push({ type: "drawing", data: d, page: d.page }),
  );
  data.notes.forEach((n) =>
    allAnnotations.push({ type: "note", data: n, page: n.page }),
  );
  if (data.texts) {
    data.texts.forEach((t) =>
      allAnnotations.push({ type: "text", data: t, page: t.page }),
    );
  }

  // Sort by page number
  allAnnotations.sort((a, b) => a.page - b.page);

  // Render each annotation
  allAnnotations.forEach((ann) => {
    const item = document.createElement("div");
    item.className = "annotation-item";

    const icon = document.createElement("div");
    icon.className = `annotation-item-icon ${ann.type}-icon`;

    if (ann.type === "highlight") {
      icon.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="10" width="16" height="4" rx="1"/></svg>';
    } else if (ann.type === "drawing") {
      icon.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
    } else if (ann.type === "note") {
      icon.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v12l-6 6H3V3z"/></svg>';
    } else if (ann.type === "text") {
      icon.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>';
    }

    const content = document.createElement("div");
    content.className = "annotation-item-content";

    const pageLine = document.createElement("div");
    pageLine.className = "annotation-item-page";
    pageLine.textContent = `Page ${ann.page}`;

    const preview = document.createElement("div");
    preview.className = "annotation-item-preview";
    if (ann.type === "note") {
      preview.textContent = ann.data.text || "(empty note)";
    } else if (ann.type === "highlight") {
      preview.textContent = "Highlight";
    } else if (ann.type === "text") {
      preview.textContent = ann.data.text;
    } else {
      preview.textContent = "Drawing";
    }

    content.appendChild(pageLine);
    content.appendChild(preview);
    item.appendChild(icon);
    item.appendChild(content);

    item.addEventListener("click", () => {
      navigateToPage(ann.page);
      switchSidebarTab("thumbnails");
    });

    annotationsList.appendChild(item);
  });
}

// Initialize app and load last PDF if available
document.addEventListener("DOMContentLoaded", () => {
  setupMenus();
  restoreSettings();

  // Listen for file open events from main process (File Association)
  if (window.electronAPI && window.electronAPI.onOpenFile) {
    window.electronAPI.onOpenFile((filePath) => {
      loadPDF(filePath);
    });
  }

  // Drag and Drop support
  document.body.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  });

  document.body.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.path.toLowerCase().endsWith(".pdf")) {
        loadPDF(file.path);
      }
    }
  });
});

// Expose functions to global scope for onclick handlers
window.openPDF = openPDF;

window.savePDFAs = async () => {
  const tab = getActiveTab();
  if (tab && tab.filePath) {
    const result = await window.electronAPI.savePDFAs(tab.filePath);
    if (result && result.success) {
      console.log("File saved to:", result.filePath);
    } else if (result && result.error) {
      alert("Error saving file: " + result.error);
    }
  } else {
    alert("No active PDF to save.");
  }
};

window.printPDF = () => {
  const tab = getActiveTab();
  if (tab) {
    window.print();
  } else {
    alert("No active PDF to print.");
  }
};

window.closeApp = closeApp;
window.zoomIn = zoomIn;
window.zoomOut = zoomOut;
window.resetZoom = resetZoom;
window.fitPage = fitPage;
window.fitWidth = fitWidth;
window.toggleContinuousMode = toggleContinuousMode;
window.toggleTwoPageView = toggleTwoPageView;
window.previousPage = previousPage;
window.nextPage = nextPage;
window.firstPage = firstPage;
window.lastPage = lastPage;
window.showHelp = showHelp;
window.closeHelp = closeHelp;
window.showAbout = showAbout;
window.switchSidebarTab = switchSidebarTab;
window.toggleDevTools = toggleDevTools;
window.closeAbout = closeAbout;
window.showDebugSettings = showDebugSettings;
window.closeDebugSettings = closeDebugSettings;
window.clearAllSettings = clearAllSettings;
window.minimizeWindow = minimizeWindow;
window.maximizeWindow = maximizeWindow;
window.closeWindow = closeWindow;

// AI Functions
window.summarizePDF = summarizePDF;
window.askAIQuestion = askAIQuestion;
window.clearAIChat = clearAIChat;
window.toggleAISidebar = toggleAISidebar;

// ============================================
// ANNOTATION SYSTEM
// ============================================

// Tool activation
function activateAnnotationTool(tool) {
  highlightBtn?.classList.remove("active");
  drawBtn?.classList.remove("active");
  noteBtn?.classList.remove("active");
  textBtn?.classList.remove("active");
  eraserBtn?.classList.remove("active");

  if (activeAnnotationTool === tool) {
    activeAnnotationTool = null;
    drawOptions.style.display = "none";
  } else {
    activeAnnotationTool = tool;
    if (tool === "highlight") highlightBtn?.classList.add("active");
    if (tool === "draw") {
      drawBtn?.classList.add("active");
      drawOptions.style.display = "flex";
    } else {
      drawOptions.style.display = "none";
    }
    if (tool === "note") noteBtn?.classList.add("active");
    if (tool === "text") textBtn?.classList.add("active");
    if (tool === "eraser") eraserBtn?.classList.add("active");
  }

  updateAnnotationLayers();
  updateAllCursors();
}

// Initialize annotation store for current document
function initAnnotationStore() {
  const tab = getActiveTab();
  if (!tab || !tab.filePath) return;

  if (!annotationStore[tab.filePath]) {
    annotationStore[tab.filePath] = {
      highlights: [],
      drawings: [],
      notes: [],
      texts: [],
    };
  }

  const saved = localStorage.getItem(`annotations_${tab.filePath}`);
  if (saved) {
    try {
      annotationStore[tab.filePath] = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load annotations:", e);
    }
  }
}

// Save annotations to localStorage
function saveAnnotations() {
  const tab = getActiveTab();
  if (!tab || !tab.filePath) return;

  const data = annotationStore[tab.filePath];
  if (data) {
    localStorage.setItem(`annotations_${tab.filePath}`, JSON.stringify(data));
  }
}

// Update annotation layers on all pages
function updateAnnotationLayers() {
  const pages = viewer.querySelectorAll(".page-wrapper");

  pages.forEach((pageWrapper) => {
    // Handle both dataset.page and dataset.pageNum
    const pageNum = parseInt(
      pageWrapper.dataset.page || pageWrapper.dataset.pageNum,
    );
    if (!pageNum || isNaN(pageNum)) return;

    let annotationLayer = pageWrapper.querySelector(".annotation-layer");

    if (!annotationLayer) {
      annotationLayer = document.createElement("div");
      annotationLayer.className = "annotation-layer";
      pageWrapper.style.position = "relative"; // Ensure wrapper is positioned
      pageWrapper.appendChild(annotationLayer);
    }

    // Clear and re-render all annotations
    annotationLayer.innerHTML = "";
    annotationLayer.onmousedown = null;
    annotationLayer.onmousemove = null;
    annotationLayer.onmouseup = null;
    annotationLayer.onclick = null;
    annotationLayer.style.cursor = "";
    delete annotationLayer.updateCursor;
    annotationLayer.classList.remove("eraser-active");

    renderHighlights(annotationLayer, pageNum);
    renderDrawings(annotationLayer, pageNum);
    renderTextAnnotations(annotationLayer, pageNum);
    renderNotes(annotationLayer, pageNum);

    if (activeAnnotationTool === "highlight") {
      annotationLayer.classList.add("active");
      setupHighlightTool(annotationLayer, pageNum);
    } else if (activeAnnotationTool === "draw") {
      annotationLayer.classList.add("active");
      setupDrawTool(annotationLayer, pageNum);
    } else if (activeAnnotationTool === "note") {
      annotationLayer.classList.add("active");
      setupNoteTool(annotationLayer, pageNum);
    } else if (activeAnnotationTool === "text") {
      annotationLayer.classList.add("active");
      setupTextTool(annotationLayer, pageNum);
    } else if (activeAnnotationTool === "eraser") {
      annotationLayer.classList.add("active");
      annotationLayer.classList.add("eraser-active");
      setupEraserTool(annotationLayer, pageNum);
    } else {
      annotationLayer.classList.remove("active");
      annotationLayer.classList.remove("eraser-active");
    }
  });
}

// Render functions (simplified for brevity)
function renderHighlights(layer, pageNum) {
  const tab = getActiveTab();
  if (!tab || !tab.filePath) return;

  const highlights = annotationStore[tab.filePath]?.highlights || [];
  highlights
    .filter((h) => h.page === pageNum)
    .forEach((highlight) => {
      const rect = document.createElement("div");
      rect.className = "highlight-rect";
      rect.style.left = `${highlight.x}%`;
      rect.style.top = `${highlight.y}%`;
      rect.style.width = `${highlight.width}%`;
      rect.style.height = `${highlight.height}%`;
      rect.style.backgroundColor = highlight.color || "#ffff00";
      layer.appendChild(rect);
    });
}

// Render text annotations
function renderTextAnnotations(layer, pageNum) {
  const tab = getActiveTab();
  if (!tab || !tab.filePath) return;

  const texts = annotationStore[tab.filePath]?.texts || [];
  texts
    .filter((t) => t.page === pageNum)
    .forEach((textData) => {
      const textDiv = document.createElement("div");
      textDiv.className = "text-annotation";
      textDiv.style.left = `${textData.x}%`;
      textDiv.style.top = `${textData.y}%`;
      textDiv.style.color = textData.color || "#000000";
      textDiv.style.fontSize = `${textData.fontSize || 16}px`;
      textDiv.textContent = textData.text;
      layer.appendChild(textDiv);
    });
}

function renderDrawings(layer, pageNum) {
  const tab = getActiveTab();
  if (!tab || !tab.filePath) return;

  const drawings = annotationStore[tab.filePath]?.drawings || [];
  const pageDrawings = drawings.filter((d) => d.page === pageNum);

  pageDrawings.forEach((drawing) => {
    const canvas = document.createElement("canvas");
    canvas.className = "ink-canvas";
    const rect = layer.getBoundingClientRect();
    canvas.width = rect.width || 800;
    canvas.height = rect.height || 1000;
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    const ctx = canvas.getContext("2d");
    ctx.strokeStyle = drawing.color || "#ff0000";
    ctx.lineWidth = drawing.width || 2;
    ctx.globalAlpha = drawing.opacity || 1;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    drawing.paths.forEach((path) => {
      ctx.beginPath();
      path.forEach((point, i) => {
        const x = (point.x / 100) * canvas.width;
        const y = (point.y / 100) * canvas.height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });

    layer.appendChild(canvas);
  });
}

function renderNotes(layer, pageNum) {
  const tab = getActiveTab();
  if (!tab || !tab.filePath) return;

  const notes = annotationStore[tab.filePath]?.notes || [];
  notes
    .filter((n) => n.page === pageNum)
    .forEach((note, index) => {
      const noteIcon = document.createElement("div");
      noteIcon.className = "sticky-note";
      noteIcon.style.left = `${note.x}%`;
      noteIcon.style.top = `${note.y}%`;
      noteIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v12l-6 6H3V3z"/></svg>`;

      noteIcon.addEventListener("click", (e) => {
        e.stopPropagation();
        showNotePopup(note, noteIcon, pageNum, notes.indexOf(note));
      });

      layer.appendChild(noteIcon);
    });
}

// Tool setup functions
function setupHighlightTool(layer, pageNum) {
  let isSelecting = false,
    startX,
    startY,
    highlightRect;

  layer.onmousedown = (e) => {
    if (activeAnnotationTool !== "highlight") return;
    isSelecting = true;
    const rect = layer.getBoundingClientRect();
    startX = ((e.clientX - rect.left) / rect.width) * 100;
    startY = ((e.clientY - rect.top) / rect.height) * 100;

    highlightRect = document.createElement("div");
    highlightRect.className = "highlight-rect";
    highlightRect.style.left = `${startX}%`;
    highlightRect.style.top = `${startY}%`;
    highlightRect.style.backgroundColor = selectedHighlightColor;
    layer.appendChild(highlightRect);
  };

  layer.onmousemove = (e) => {
    if (!isSelecting || !highlightRect) return;
    const rect = layer.getBoundingClientRect();
    const currentX = ((e.clientX - rect.left) / rect.width) * 100;
    const currentY = ((e.clientY - rect.top) / rect.height) * 100;

    highlightRect.style.left = `${Math.min(startX, currentX)}%`;
    highlightRect.style.top = `${Math.min(startY, currentY)}%`;
    highlightRect.style.width = `${Math.abs(currentX - startX)}%`;
    highlightRect.style.height = `${Math.abs(currentY - startY)}%`;
  };

  layer.onmouseup = (e) => {
    if (!isSelecting) return;
    isSelecting = false;

    const rect = layer.getBoundingClientRect();
    const currentX = ((e.clientX - rect.left) / rect.width) * 100;
    const currentY = ((e.clientY - rect.top) / rect.height) * 100;
    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);

    if (width > 1 && height > 1) {
      const tab = getActiveTab();
      if (tab && tab.filePath) {
        if (!annotationStore[tab.filePath]) {
          annotationStore[tab.filePath] = {
            highlights: [],
            drawings: [],
            notes: [],
          };
        }
        const newHighlight = {
          page: pageNum,
          x: Math.min(startX, currentX),
          y: Math.min(startY, currentY),
          width,
          height,
          color: selectedHighlightColor,
        };
        annotationStore[tab.filePath].highlights.push(newHighlight);

        // Add to undo stack
        initActionHistory(tab.filePath);
        const history = actionHistory[tab.filePath];
        history.undoStack.push({
          type: "highlight",
          page: pageNum,
          data: newHighlight,
        });
        history.redoStack = []; // Clear redo stack

        saveAnnotations();
        updateUndoRedoButtons();
        updateAnnotationLayers();
      }
    } else if (highlightRect) {
      highlightRect.remove();
    }
    highlightRect = null;
  };
}

function setupEraserTool(layer, pageNum) {
  let isErasing = false;

  const handleErase = (e) => {
    if (!isErasing) return;
    const rect = layer.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const tab = getActiveTab();
    if (!tab || !tab.filePath || !annotationStore[tab.filePath]) return;

    const drawings = annotationStore[tab.filePath].drawings.filter(
      (d) => d.page === pageNum,
    );
    let reRender = false;

    drawings.forEach((drawing) => {
      for (let i = drawing.paths.length - 1; i >= 0; i--) {
        const path = drawing.paths[i];
        if (isPointNearPath(x, y, path)) {
          // Remove path
          const removedPath = drawing.paths.splice(i, 1)[0];

          // Add to undo stack
          initActionHistory(tab.filePath);
          const history = actionHistory[tab.filePath];
          history.undoStack.push({
            type: "erase",
            page: pageNum,
            drawingId: annotationStore[tab.filePath].drawings.indexOf(drawing),
            path: removedPath,
            // Store properties to recreate drawing group if needed
            color: drawing.color,
            width: drawing.width,
            opacity: drawing.opacity,
          });
          history.redoStack = [];

          reRender = true;
        }
      }
    });

    // Cleanup empty drawing groups
    annotationStore[tab.filePath].drawings = annotationStore[
      tab.filePath
    ].drawings.filter((d) => d.paths.length > 0);

    if (reRender) {
      saveAnnotations();
      updateAnnotationLayers();
      updateUndoRedoButtons();
    }

    function isPointNearPath(x, y, path) {
      const threshold = 1.0; // 1% of page size approx
      for (const point of path) {
        const dist = Math.sqrt(
          Math.pow(x - point.x, 2) + Math.pow(y - point.y, 2),
        );
        if (dist < threshold) return true;
      }
      return false;
    }

    function setupDrawTool(layer, pageNum) {
      const canvas = document.createElement("canvas");
      canvas.className = "ink-canvas active";
      const rect = layer.getBoundingClientRect();
      canvas.width = rect.width || 800;
      canvas.height = rect.height || 1000;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      layer.appendChild(canvas);

      const ctx = canvas.getContext("2d");
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      let isDrawing = false,
        currentPath = [];
      const tab = getActiveTab();
      if (tab && tab.filePath) {
        initActionHistory(tab.filePath);
        updateUndoRedoButtons();
      }

      const getToolCursor = () => {
        let svgContent;
        let hotSpotX = 0,
          hotSpotY = 0;
        const color = selectedDrawColor;

        if (selectedBrushStyle === "highlighter") {
          svgContent = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(1px 1px 1px black);"><path d="M9 11l-6 6v3h9l3-3"></path><path d="M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"></path></svg>`;
          hotSpotX = 3;
          hotSpotY = 20;
        } else if (selectedBrushStyle === "marker") {
          svgContent = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(1px 1px 1px black);"><path d="M21 7L13 15L9 11L17 3L21 7Z"></path><path d="M11.5 13.5L8.5 10.5L3 16V21H8L13.5 15.5L10.5 12.5"></path></svg>`;
          hotSpotX = 3;
          hotSpotY = 20;
        } else {
          // pen
          svgContent = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(1px 1px 1px black);"><path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path><path d="M2 2l7.586 7.586"></path><circle cx="11" cy="11" r="2"></circle></svg>`;
          hotSpotX = 2;
          hotSpotY = 2;
        }
        const url = "data:image/svg+xml;utf8," + encodeURIComponent(svgContent);
        return `url('${url}') ${hotSpotX} ${hotSpotY}, auto`;
      };

      const updateCursor = () => {
        canvas.style.cursor = getToolCursor();
      };
      updateCursor();
      canvas.updateCursor = updateCursor;

      canvas.onmousedown = (e) => {
        if (activeAnnotationTool !== "draw") return;
        isDrawing = true;

        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        currentPath = [{ x, y }];

        // Initial draw to prevent flicker if just clicking
        renderCurrentPath(e.clientX, e.clientY);
      };

      const renderCurrentPath = (cursorX, cursorY) => {
        // Clear the active canvas for clean redraw (essential for transparency/highlight)
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Set styles based on current selection
        ctx.strokeStyle = selectedDrawColor;
        if (selectedBrushStyle === "highlighter") {
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = Math.max(selectedBrushSize, 10);
        } else if (selectedBrushStyle === "marker") {
          ctx.globalAlpha = 0.7;
          ctx.lineWidth = selectedBrushSize;
        } else {
          ctx.globalAlpha = 1;
          ctx.lineWidth = selectedBrushSize;
        }
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.beginPath();
        // Convert normalized coordinates to pixels
        const startX = (currentPath[0].x / 100) * canvas.width;
        const startY = (currentPath[0].y / 100) * canvas.height;
        ctx.moveTo(startX, startY);

        for (let i = 1; i < currentPath.length; i++) {
          const px = (currentPath[i].x / 100) * canvas.width;
          const py = (currentPath[i].y / 100) * canvas.height;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      canvas.onmousemove = (e) => {
        if (!isDrawing) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        currentPath.push({ x, y });

        renderCurrentPath(e.clientX, e.clientY);
      };

      canvas.onmouseup = () => {
        if (!isDrawing) return;
        isDrawing = false;

        if (currentPath.length > 2) {
          const tab = getActiveTab();
          if (tab && tab.filePath) {
            if (!annotationStore[tab.filePath]) {
              annotationStore[tab.filePath] = {
                highlights: [],
                drawings: [],
                notes: [],
              };
            }
            // Check for existing drawing group with same style (color, width, opacity)
            const opacity =
              selectedBrushStyle === "highlighter"
                ? 0.4
                : selectedBrushStyle === "marker"
                  ? 0.7
                  : 1;
            const width =
              selectedBrushStyle === "highlighter"
                ? Math.max(selectedBrushSize, 10)
                : selectedBrushSize;

            let drawing = annotationStore[tab.filePath].drawings.find(
              (d) =>
                d.page === pageNum &&
                d.color === selectedDrawColor &&
                d.width === width &&
                d.opacity === opacity,
            );

            if (!drawing) {
              drawing = {
                page: pageNum,
                color: selectedDrawColor,
                width: width,
                opacity: opacity,
                paths: [],
              };
              annotationStore[tab.filePath].drawings.push(drawing);
            }
            drawing.paths.push(currentPath);

            // Add to undo stack
            initActionHistory(tab.filePath);
            const history = actionHistory[tab.filePath];
            history.undoStack.push({
              type: "drawing",
              page: pageNum,
              path: currentPath,
              color: selectedDrawColor,
              width: width,
              opacity: opacity,
            });
            history.redoStack = []; // Clear redo stack on new action

            saveAnnotations();
            updateUndoRedoButtons();

            // Commit visual stroke to a new permanent canvas
            // This avoids clearing the active canvas and having to re-draw EVERYTHING.
            // We clone the active canvas logic for this stroke.
            const committedCanvas = document.createElement("canvas");
            committedCanvas.className = "ink-canvas";
            committedCanvas.width = canvas.width;
            committedCanvas.height = canvas.height;
            committedCanvas.style.width = "100%";
            committedCanvas.style.height = "100%";

            const cCtx = committedCanvas.getContext("2d");
            cCtx.drawImage(canvas, 0, 0); // Copy the active canvas to the new one

            // Insert before the active canvas so new strokes appear on top if needed
            layer.insertBefore(committedCanvas, canvas);

            // Clear active canvas for next stroke
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
        }
        currentPath = [];
      };
    }

    function setupTextTool(layer, pageNum) {
      layer.onclick = (e) => {
        if (activeAnnotationTool !== "text") return;
        if (e.target !== layer && !e.target.classList.contains("ink-canvas"))
          return;

        // Prevent multiple inputs
        if (document.querySelector(".text-annotation-input")) return;

        const rect = layer.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        const input = document.createElement("textarea");
        input.className = "text-annotation-input";
        input.style.left = `${x}%`;
        input.style.top = `${y}%`;
        input.style.color = selectedTextColor;
        input.placeholder = "Type here...";

        layer.appendChild(input);
        input.focus();

        const updateCursor = () => {
          const svg = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(1px 1px 1px black);"><path d="M4 7V4h16v3"></path><path d="M9 20h6"></path><path d="M12 4v16"></path></svg>`;
          const url = "data:image/svg+xml;utf8," + encodeURIComponent(svg);
          layer.style.cursor = `url('${url}') 12 12, auto`;
        };
        updateCursor();
        layer.updateCursor = updateCursor;

        let isRemoving = false;
        const saveText = () => {
          if (isRemoving) return;
          isRemoving = true;
          input.removeEventListener("blur", saveText);

          const text = input.value.trim();
          if (text) {
            const tab = getActiveTab();
            if (tab && tab.filePath) {
              if (!annotationStore[tab.filePath]) {
                annotationStore[tab.filePath] = {
                  highlights: [],
                  drawings: [],
                  notes: [],
                  texts: [],
                };
              }
              if (!annotationStore[tab.filePath].texts) {
                annotationStore[tab.filePath].texts = [];
              }

              const newText = {
                page: pageNum,
                x,
                y,
                text,
                color: selectedTextColor,
                fontSize: 16,
              };

              annotationStore[tab.filePath].texts.push(newText);

              // Add to undo stack
              initActionHistory(tab.filePath);
              const history = actionHistory[tab.filePath];
              history.undoStack.push({
                type: "text",
                page: pageNum,
                data: newText,
              });
              history.redoStack = []; // Clear redo stack

              saveAnnotations();
              updateAnnotationLayers();
              updateUndoRedoButtons();
              generateAnnotationsList();
            }
          }
          input.remove();
        };

        input.addEventListener("blur", saveText);
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            input.blur();
          }
          if (e.key === "Escape") {
            if (isRemoving) return;
            isRemoving = true;
            input.removeEventListener("blur", saveText);
            input.remove();
          }
        });
      };
    }

    function setupNoteTool(layer, pageNum) {
      layer.onclick = (e) => {
        if (activeAnnotationTool !== "note" || e.target !== layer) return;

        const rect = layer.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        const tab = getActiveTab();
        if (tab && tab.filePath) {
          if (!annotationStore[tab.filePath]) {
            annotationStore[tab.filePath] = {
              highlights: [],
              drawings: [],
              notes: [],
            };
          }
          const note = { page: pageNum, x, y, text: "" };
          annotationStore[tab.filePath].notes.push(note);
          saveAnnotations();
          updateAnnotationLayers();
        }
      };
    }

    function showNotePopup(note, icon, pageNum, noteIndex) {
      document.querySelectorAll(".note-popup").forEach((p) => p.remove());

      const popup = document.createElement("div");
      popup.className = "note-popup";
      popup.innerHTML = `
    <div class="note-popup-header">
      <span>Note</span>
      <button class="note-delete-btn">✕</button>
    </div>
    <textarea placeholder="Enter note text...">${note.text || ""}</textarea>
  `;

      const deleteBtn = popup.querySelector(".note-delete-btn");
      const textarea = popup.querySelector("textarea");

      deleteBtn.onclick = () => {
        const tab = getActiveTab();
        if (tab && tab.filePath) {
          annotationStore[tab.filePath].notes.splice(noteIndex, 1);
          saveAnnotations();
          updateAnnotationLayers();
          updateUndoRedoButtons();
        }
      };

      textarea.oninput = () => {
        note.text = textarea.value;
        saveAnnotations();
      };

      textarea.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          popup.remove();
        }
      });

      const iconRect = icon.getBoundingClientRect();
      popup.style.left = `${iconRect.right + 10}px`;
      popup.style.top = `${iconRect.top}px`;

      document.body.appendChild(popup);
      textarea.focus();

      setTimeout(() => {
        const closePopup = (e) => {
          if (!popup.contains(e.target) && !icon.contains(e.target)) {
            popup.remove();
            document.removeEventListener("click", closePopup);
          }
        };
        document.addEventListener("click", closePopup);
      }, 100);
    }

    function clearAllAnnotations() {
      const tab = getActiveTab();
      if (!tab || !tab.filePath) return;

      if (confirm("Clear all annotations for this document?")) {
        annotationStore[tab.filePath] = {
          highlights: [],
          drawings: [],
          notes: [],
          texts: [],
        };
        saveAnnotations();
        updateAnnotationLayers();
        updateUndoRedoButtons();
      }
    }
  };

  // Event listeners
  highlightBtn?.addEventListener("click", () =>
    activateAnnotationTool("highlight"),
  );
  drawBtn?.addEventListener("click", () => activateAnnotationTool("draw"));
  noteBtn?.addEventListener("click", () => activateAnnotationTool("note"));
  textBtn?.addEventListener("click", () => activateAnnotationTool("text"));
  eraserBtn?.addEventListener("click", () => activateAnnotationTool("eraser"));
  clearAnnsBtn?.addEventListener("click", clearAllAnnotations);

  // Color picker event listeners
  highlightColorPicker?.addEventListener("change", (e) => {
    selectedHighlightColor = e.target.value;
  });

  drawColorPicker?.addEventListener("change", (e) => {
    selectedDrawColor = e.target.value;
    updateAllCursors();
  });

  textColorPicker?.addEventListener("change", (e) => {
    selectedTextColor = e.target.value;
  });

  brushSizeSelect?.addEventListener("change", (e) => {
    selectedBrushSize = parseInt(e.target.value);
    updateAllCursors();
  });

  // Brush style buttons
  penBtn?.addEventListener("click", () => setActiveBrushStyle("pen"));
  markerBtn?.addEventListener("click", () => setActiveBrushStyle("marker"));
  highlighterBtn?.addEventListener("click", () =>
    setActiveBrushStyle("highlighter"),
  );

  function setActiveBrushStyle(style) {
    selectedBrushStyle = style;

    // Update UI
    penBtn?.classList.toggle("active", style === "pen");
    markerBtn?.classList.toggle("active", style === "marker");
    highlighterBtn?.classList.toggle("active", style === "highlighter");

    updateAllCursors();
  }

  // Undo/Redo event listeners
  undoDrawBtn?.addEventListener("click", undoAction);
  redoDrawBtn?.addEventListener("click", redoAction);

  // ============================================
  // ANNOTATION ENHANCEMENTS
  // ============================================

  // Undo/Redo functionality for animations
  function initActionHistory(filePath) {
    if (!actionHistory[filePath]) {
      actionHistory[filePath] = { undoStack: [], redoStack: [] };
    }
  }

  function updateUndoRedoButtons() {
    if (!undoDrawBtn || !redoDrawBtn) return; // Safety check
    const tab = getActiveTab();
    if (!tab || !tab.filePath) {
      undoDrawBtn.disabled = true;
      redoDrawBtn.disabled = true;
      return;
    }

    const history = actionHistory[tab.filePath];

    undoDrawBtn.disabled = !history || history.undoStack.length === 0;
    redoDrawBtn.disabled = !history || history.redoStack.length === 0;
  }

  function undoAction() {
    const tab = getActiveTab();
    if (!tab || !tab.filePath) return;

    initActionHistory(tab.filePath);
    const history = actionHistory[tab.filePath];

    if (history.undoStack.length === 0) return;

    const lastAction = history.undoStack.pop();
    history.redoStack.push(lastAction);

    if (lastAction.type === "drawing") {
      // Remove the path from the correct drawing group on the specific page
      const drawing = annotationStore[tab.filePath]?.drawings.find(
        (d) =>
          d.page === lastAction.page &&
          d.color === lastAction.color &&
          d.width === lastAction.width &&
          d.opacity === lastAction.opacity,
      );
      if (drawing) {
        // Find and remove the specific path
        const idx = drawing.paths.lastIndexOf(lastAction.path);
        if (idx > -1) drawing.paths.splice(idx, 1);
      }
    } else if (lastAction.type === "highlight") {
      // Remove the highlight
      const highlights = annotationStore[tab.filePath]?.highlights;
      if (highlights) {
        const index = highlights.indexOf(lastAction.data);
        if (index > -1) {
          highlights.splice(index, 1);
        } else {
          // Fallback if object reference lost (shouldn't happen in session)
          // matches by properties
          const foundIndex = highlights.findIndex(
            (h) =>
              h.page === lastAction.data.page &&
              h.x === lastAction.data.x &&
              h.y === lastAction.data.y &&
              h.width === lastAction.data.width &&
              h.height === lastAction.data.height,
          );
          if (foundIndex > -1) highlights.splice(foundIndex, 1);
        }
      }
    } else if (lastAction.type === "erase") {
      // Restore the erased path
      let drawing =
        annotationStore[tab.filePath]?.drawings[lastAction.drawingId];
      // If drawing group was removed (empty), recreate it?
      // Actually, drawingId might be invalid if other groups were removed.
      // Better to find by properties or just append a new group if needed.
      // For simplicity, let's try to match properties or create new.

      // Attempt to find matching group
      drawing = annotationStore[tab.filePath]?.drawings.find(
        (d) =>
          d.page === lastAction.page &&
          d.color === lastAction.color &&
          d.width === lastAction.width &&
          d.opacity === lastAction.opacity,
      );

      if (!drawing) {
        drawing = {
          page: lastAction.page,
          color: lastAction.color,
          width: lastAction.width,
          opacity: lastAction.opacity,
          paths: [],
        };
        annotationStore[tab.filePath].drawings.push(drawing);
      }
      drawing.paths.push(lastAction.path);
    } else if (lastAction.type === "text") {
      // Remove the text
      const texts = annotationStore[tab.filePath]?.texts;
      if (texts) {
        const index = texts.indexOf(lastAction.data);
        if (index > -1) {
          texts.splice(index, 1);
        }
      }
    }

    saveAnnotations();
    updateAnnotationLayers();
    updateUndoRedoButtons();
  }

  function redoAction() {
    const tab = getActiveTab();
    if (!tab || !tab.filePath) return;

    initActionHistory(tab.filePath);
    const history = actionHistory[tab.filePath];

    if (history.redoStack.length === 0) return;

    const actionToRedo = history.redoStack.pop();
    history.undoStack.push(actionToRedo);

    if (actionToRedo.type === "drawing") {
      // Add the path back to its original group (or create one)
      let drawing = annotationStore[tab.filePath]?.drawings.find(
        (d) =>
          d.page === actionToRedo.page &&
          d.color === actionToRedo.color &&
          d.width === actionToRedo.width &&
          d.opacity === actionToRedo.opacity,
      );

      if (!drawing) {
        drawing = {
          page: actionToRedo.page,
          color: actionToRedo.color,
          width: actionToRedo.width,
          opacity: actionToRedo.opacity,
          paths: [],
        };
        if (!annotationStore[tab.filePath]) {
          annotationStore[tab.filePath] = {
            highlights: [],
            drawings: [],
            notes: [],
            texts: [],
          };
        }
        annotationStore[tab.filePath].drawings.push(drawing);
      }
      drawing.paths.push(actionToRedo.path);
    } else if (actionToRedo.type === "highlight") {
      // Add the highlight back
      if (!annotationStore[tab.filePath]) {
        annotationStore[tab.filePath] = {
          highlights: [],
          drawings: [],
          notes: [],
          texts: [],
        };
      }
      annotationStore[tab.filePath].highlights.push(actionToRedo.data);
    } else if (actionToRedo.type === "text") {
      // Add text back
      if (!annotationStore[tab.filePath]) {
        annotationStore[tab.filePath] = {
          highlights: [],
          drawings: [],
          notes: [],
          texts: [],
        };
      }
      if (!annotationStore[tab.filePath].texts)
        annotationStore[tab.filePath].texts = [];
      annotationStore[tab.filePath].texts.push(actionToRedo.data);
    } else if (actionToRedo.type === "erase") {
      // Re-erase the path
      // We need to find the specific path to remove again.
      // Since we pushed it back, it should be the last one in the compatible group?
      // Or we just look for exact path match.
      const drawings = annotationStore[tab.filePath]?.drawings.filter(
        (d) =>
          d.page === actionToRedo.page &&
          d.color === actionToRedo.color &&
          d.width === actionToRedo.width &&
          d.opacity === actionToRedo.opacity,
      );

      for (const drawing of drawings) {
        const idx = drawing.paths.indexOf(actionToRedo.path);
        if (idx > -1) {
          drawing.paths.splice(idx, 1);
          break;
        }
      }
      // Cleanup empty drawing groups
      annotationStore[tab.filePath].drawings = annotationStore[
        tab.filePath
      ].drawings.filter((d) => d.paths.length > 0);
    }

    saveAnnotations();
    updateAnnotationLayers();
    updateUndoRedoButtons();
  }
}
