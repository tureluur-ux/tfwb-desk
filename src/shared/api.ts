export type Language = 'en' | 'nl'
export type Theme = 'dark' | 'light' | 'system'

export interface AppSettings {
  language: Language
  theme: Theme
  automaticUpdates: boolean
}

export interface SelectedFile {
  id: string
  name: string
  size: number
}

export interface SelectedFolder {
  id: string
  name: string
}

export interface DuplicateGroup {
  size: number
  files: string[]
}

export interface ActivityEntry {
  id: number
  action: string
  detail: string
  createdAt: string
}

export interface UpdateStatus {
  state: 'checking' | 'available' | 'not-available' | 'downloaded' | 'error'
  message: string
  version?: string
}

export interface OmniDeskApi {
  getSettings(): Promise<AppSettings>
  setSettings(settings: AppSettings): Promise<AppSettings>
  getRecentActivity(): Promise<ActivityEntry[]>
  selectPdfFiles(): Promise<SelectedFile[]>
  selectDroppedPdfFiles(files: File[]): Promise<SelectedFile[]>
  mergePdfs(fileIds: string[]): Promise<string | null>
  splitPdf(fileId: string): Promise<string | null>
  selectFolder(): Promise<SelectedFolder | null>
  scanDuplicates(folderId: string): Promise<DuplicateGroup[]>
  checkForUpdates(): Promise<UpdateStatus>
  downloadUpdate(): Promise<void>
  installUpdate(): Promise<void>
  getUpdateStatus(): Promise<UpdateStatus | null>
  onUpdateStatus(callback: (status: UpdateStatus) => void): () => void
}

declare global {
  interface Window {
    omnidesk: OmniDeskApi
  }
}
