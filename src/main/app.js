const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

const { app, BrowserWindow, ipcMain, dialog, Menu } = require("electron");
const fs = require("fs");
const aiService = require("./ai-service");

let mainWindow = null;
let filePathToOpen = null;

// Single Instance Lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", (event, commandLine) => {
    // Someone tried to run a second instance, we should focus our window.
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();

      // Handle file path from second instance
      const lastArg = commandLine.pop();
      if (lastArg && lastArg.toLowerCase().endsWith(".pdf")) {
        mainWindow.webContents.send("open-file", lastArg);
      }
    }
  });

  // Check for file path in process arguments on initial launch
  const pdfArg = process.argv.find((arg) => arg.toLowerCase().endsWith(".pdf"));
  if (pdfArg) {
    filePathToOpen = pdfArg;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    frame: false,
    icon: path.join(__dirname, "../../assets", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  !app.isPackaged && mainWindow.webContents.openDevTools();
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();

    // If there's a file to open from startup, send it now
    if (filePathToOpen) {
      mainWindow.webContents.send("open-file", filePathToOpen);
      filePathToOpen = null;
    }
  });

  // Handle macOS file open
  app.on("open-file", (event, path) => {
    event.preventDefault();
    if (mainWindow) {
      mainWindow.webContents.send("open-file", path);
    } else {
      filePathToOpen = path;
    }
  });

  // Disable default menu
  Menu.setApplicationMenu(null);
}

// Set app name
app.name = "ocaPDF";

// IPC handler for PDF file selection
ipcMain.handle("select-pdf", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: "PDFs", extensions: ["pdf"] }],
  });

  if (!result.canceled) {
    return result.filePaths[0];
  }
  return null;
});

// IPC handlers for window controls
ipcMain.handle("window-minimize", () => {
  const windows = BrowserWindow.getAllWindows();
  if (windows.length > 0) {
    windows[0].minimize();
  }
});

ipcMain.handle("window-maximize", () => {
  const windows = BrowserWindow.getAllWindows();
  if (windows.length > 0) {
    const win = windows[0];
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
  }
});

ipcMain.handle("window-close", () => {
  const windows = BrowserWindow.getAllWindows();
  if (windows.length > 0) {
    windows[0].close();
  }
});

ipcMain.handle("toggle-devtools", () => {
  const windows = BrowserWindow.getAllWindows();
  if (windows.length > 0) {
    windows[0].webContents.toggleDevTools();
  }
});

ipcMain.handle("save-pdf-as", async (event, sourcePath) => {
  const result = await dialog.showSaveDialog({
    defaultPath: path.basename(sourcePath),
    filters: [{ name: "PDFs", extensions: ["pdf"] }],
  });

  if (!result.canceled && result.filePath) {
    try {
      fs.copyFileSync(sourcePath, result.filePath);
      return { success: true, filePath: result.filePath };
    } catch (err) {
      console.error("Error saving file:", err);
      return { success: false, error: err.message };
    }
  }
  return { canceled: true };
});

ipcMain.handle("print-pdf", () => {
  const windows = BrowserWindow.getAllWindows();
  if (windows.length > 0) {
    windows[0].webContents.print({ silent: false, printBackground: true });
  }
});

ipcMain.handle("ai-check-key", () => {
  return aiService.checkApiKey();
});

ipcMain.handle("ai-summarize", async (event, text) => {
  try {
    const summary = await aiService.summarize(text);
    return { success: true, result: summary };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle("ai-ask", async (event, text, question) => {
  try {
    const answer = await aiService.askQuestion(text, question);
    return { success: true, result: answer };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle("ai-explain", async (event, text) => {
  try {
    const explanation = await aiService.explainText(text);
    return { success: true, result: explanation };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.on("ready", createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
