const { contextBridge, ipcRenderer } = require("electron");

// Expose safe IPC methods
contextBridge.exposeInMainWorld("electronAPI", {
  selectPDF: () => ipcRenderer.invoke("select-pdf"),
  minimizeWindow: () => ipcRenderer.invoke("window-minimize"),
  maximizeWindow: () => ipcRenderer.invoke("window-maximize"),
  closeWindow: () => ipcRenderer.invoke("window-close"),
  toggleDevTools: () => ipcRenderer.invoke("toggle-devtools"),
  onOpenFile: (callback) => ipcRenderer.on("open-file", (event, path) => callback(path)),
  savePDFAs: (sourcePath) => ipcRenderer.invoke("save-pdf-as", sourcePath),
  printPDF: () => ipcRenderer.invoke("print-pdf"),
  checkAIKey: () => ipcRenderer.invoke("ai-check-key"),
  aiSummarize: (text) => ipcRenderer.invoke("ai-summarize", text),
  aiAsk: (text, question) => ipcRenderer.invoke("ai-ask", text, question),
  aiExplain: (text) => ipcRenderer.invoke("ai-explain", text),
});
