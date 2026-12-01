import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type {
  ActivityEntry,
  AppSettings,
  DuplicateGroup,
  OmniDeskApi,
  SelectedFile,
  SelectedFolder,
  UpdateStatus,
} from '../shared/api'

const api: OmniDeskApi = {
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<AppSettings>,
  setSettings: (settings) => ipcRenderer.invoke('settings:set', settings) as Promise<AppSettings>,
  getRecentActivity: () => ipcRenderer.invoke('activity:get') as Promise<ActivityEntry[]>,
  selectPdfFiles: () => ipcRenderer.invoke('pdf:select') as Promise<SelectedFile[]>,
  selectDroppedPdfFiles: (files) => {
    const filePaths = files.map((file) => webUtils.getPathForFile(file))
    return ipcRenderer.invoke('pdf:import-drop', filePaths) as Promise<SelectedFile[]>
  },
  mergePdfs: (fileIds) => ipcRenderer.invoke('pdf:merge', fileIds) as Promise<string | null>,
  splitPdf: (fileId) => ipcRenderer.invoke('pdf:split', fileId) as Promise<string | null>,
  selectFolder: () => ipcRenderer.invoke('files:select-folder') as Promise<SelectedFolder | null>,
  scanDuplicates: (folderId) =>
    ipcRenderer.invoke('files:scan-duplicates', folderId) as Promise<DuplicateGroup[]>,
  checkForUpdates: () => ipcRenderer.invoke('updates:check') as Promise<UpdateStatus>,
  downloadUpdate: () => ipcRenderer.invoke('updates:download') as Promise<void>,
  installUpdate: () => ipcRenderer.invoke('updates:install') as Promise<void>,
  getUpdateStatus: () => ipcRenderer.invoke('updates:get-status') as Promise<UpdateStatus | null>,
  onUpdateStatus: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, status: UpdateStatus) => callback(status)
    ipcRenderer.on('updates:status', listener)
    return () => ipcRenderer.removeListener('updates:status', listener)
  },
}

contextBridge.exposeInMainWorld('omnidesk', api)
