import type { JuxtaBridge, OpenedFile, SaveReportRequest, SaveReportResult } from "@juxta/shared";
import { IPC } from "@juxta/shared";
import { contextBridge, ipcRenderer } from "electron";

// contextBridge로 노출하는 최소·타입드 IPC 표면 (화이트리스트).
const bridge: JuxtaBridge = {
  openFile: (): Promise<OpenedFile | null> => ipcRenderer.invoke(IPC.openFile),
  saveReport: (req: SaveReportRequest): Promise<SaveReportResult> =>
    ipcRenderer.invoke(IPC.saveReport, req),
};

contextBridge.exposeInMainWorld("juxta", bridge);
