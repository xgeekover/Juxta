import { readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import type { OpenedFile, SaveReportResult } from "@juxta/shared";
import { IPC, SaveReportRequestSchema } from "@juxta/shared";
import { app, BrowserWindow, dialog, ipcMain } from "electron";

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: "Juxta",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      // NFR-SEC-01: 렌더러 격리 하드닝
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => win.show());

  // 네트워크 0 원칙: 외부 네비게이션/새 창을 차단한다.
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

function registerIpc(): void {
  ipcMain.handle(IPC.openFile, async (): Promise<OpenedFile | null> => {
    const res = await dialog.showOpenDialog({
      properties: ["openFile"],
      filters: [
        { name: "JSON / XML / CSV", extensions: ["json", "xml", "csv", "tsv"] },
        { name: "All Files", extensions: ["*"] },
      ],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const path = res.filePaths[0];
    const content = await readFile(path, "utf8");
    return { path, name: basename(path), content };
  });

  ipcMain.handle(IPC.saveReport, async (_event, payload): Promise<SaveReportResult> => {
    // NFR-SEC-01: 모든 IPC 페이로드를 Zod로 검증한다.
    const req = SaveReportRequestSchema.parse(payload);
    const res = await dialog.showSaveDialog({ defaultPath: req.suggestedName });
    if (res.canceled || !res.filePath) return { saved: false };
    await writeFile(res.filePath, req.content, "utf8");
    return { saved: true, path: res.filePath };
  });
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
