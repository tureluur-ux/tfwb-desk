import { app, BrowserWindow, dialog, ipcMain, Menu, type IpcMainInvokeEvent } from 'electron'
import { autoUpdater } from 'electron-updater'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { AppDatabase } from './database'
import { LocalWorkflows } from './workflows'
import type { AppSettings, UpdateStatus } from '../shared/api'

const currentDirectory = fileURLToPath(new URL('.', import.meta.url))
const preloadPath = join(currentDirectory, '../preload/index.cjs')
const workflows = new LocalWorkflows()
let mainWindow: BrowserWindow | null = null
let database: AppDatabase | null = null
let automaticUpdates = false
let latestUpdateStatus: UpdateStatus | null = null

function assertTrustedSender(event: IpcMainInvokeEvent): void {
  if (event.senderFrame !== event.sender.mainFrame) throw new Error('Untrusted IPC frame.')
  const frameUrl = new URL(event.senderFrame.url)
  const rendererUrl = process.env.ELECTRON_RENDERER_URL
  const expectedFileUrl = pathToFileURL(join(currentDirectory, '../renderer/index.html')).href
  const isTrusted =
    app.isPackaged
      ? frameUrl.href === expectedFileUrl
      : rendererUrl !== undefined && frameUrl.origin === new URL(rendererUrl).origin
  if (!isTrusted) throw new Error('Untrusted IPC origin.')
}

function getMainWindow(): BrowserWindow {
  if (!mainWindow || mainWindow.isDestroyed()) throw new Error('The application window is not available.')
  return mainWindow
}

function registerHandler<T extends unknown[], R>(
  channel: string,
  handler: (event: IpcMainInvokeEvent, ...args: T) => R | Promise<R>,
): void {
  ipcMain.handle(channel, (event, ...args: unknown[]) => {
    assertTrustedSender(event)
    return handler(event, ...(args as T))
  })
}

function getDatabase(): AppDatabase {
  if (!database) throw new Error('The local database is not ready.')
  return database
}

function sendUpdateStatus(status: UpdateStatus): void {
  latestUpdateStatus = status
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('updates:status', status)
  }
}

function registerUpdateEvents(): void {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false
  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ state: 'checking', message: 'Checking for updates…' })
  })
  autoUpdater.on('update-available', (info) => {
    const status = {
      state: 'available',
      message: `Version ${info.version} is available.`,
      version: info.version,
    } satisfies UpdateStatus
    sendUpdateStatus(status)
    if (automaticUpdates) {
      void autoUpdater.downloadUpdate().catch((error: unknown) => {
        sendUpdateStatus({
          state: 'error',
          message: error instanceof Error ? error.message : 'Could not download the update.',
        })
      })
    }
  })
  autoUpdater.on('update-not-available', () => {
    sendUpdateStatus({ state: 'not-available', message: 'You are up to date.' })
  })
  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      state: 'downloaded',
      message: `Version ${info.version} is ready to install.`,
      version: info.version,
    })
  })
  autoUpdater.on('error', (error) => {
    sendUpdateStatus({ state: 'error', message: error.message })
  })
}

function registerIpcHandlers(): void {
  registerHandler('settings:get', () => getDatabase().getSettings())
  registerHandler('settings:set', async (_event, settings: AppSettings) => {
    const wasAutomatic = automaticUpdates
    const saved = await getDatabase().setSettings(settings)
    automaticUpdates = saved.automaticUpdates
    if (!wasAutomatic && automaticUpdates && app.isPackaged) void checkForUpdates()
    return saved
  })
  registerHandler('activity:get', () => getDatabase().getRecentActivity())
  registerHandler('updates:get-status', () => latestUpdateStatus)

  registerHandler('pdf:select', async () => {
    const selection = await dialog.showOpenDialog(getMainWindow(), {
      title: 'Choose PDF files',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'PDF documents', extensions: ['pdf'] }],
    })
    return selection.canceled ? [] : workflows.rememberPdfs(selection.filePaths)
  })

  registerHandler('pdf:import-drop', async (_event, filePaths: string[]) => {
    if (
      !Array.isArray(filePaths) ||
      filePaths.length > 50 ||
      filePaths.some((filePath) => typeof filePath !== 'string')
    ) {
      throw new Error('Choose no more than 50 PDF files at a time.')
    }
    return workflows.rememberPdfs(filePaths)
  })

  registerHandler('pdf:merge', async (_event, fileIds: string[]) => {
    if (!Array.isArray(fileIds) || fileIds.length > 50 || fileIds.some((id) => typeof id !== 'string')) {
      throw new Error('Choose between two and 50 PDF files.')
    }
    if (fileIds.length < 2) throw new Error('Choose at least two PDF files to merge.')
    const selection = await dialog.showSaveDialog(getMainWindow(), {
      title: 'Save merged PDF',
      defaultPath: 'merged.pdf',
      filters: [{ name: 'PDF document', extensions: ['pdf'] }],
    })
    if (selection.canceled || !selection.filePath) return null
    await workflows.mergePdfs(fileIds, selection.filePath)
    await getDatabase().addActivity('pdf.merge', `${fileIds.length} PDF files`)
    return basename(selection.filePath)
  })

  registerHandler('pdf:split', async (_event, fileId: string) => {
    if (typeof fileId !== 'string') throw new Error('Choose a PDF file first.')
    const selection = await dialog.showOpenDialog(getMainWindow(), {
      title: 'Choose a folder for the split pages',
      properties: ['openDirectory', 'createDirectory'],
    })
    if (selection.canceled || !selection.filePaths[0]) return null
    const result = await workflows.splitPdf(fileId, selection.filePaths[0])
    await getDatabase().addActivity('pdf.split', `${result.pageCount} pages`)
    return `${result.pageCount} pages saved to ${result.outputDirectory}`
  })

  registerHandler('files:select-folder', async () => {
    const selection = await dialog.showOpenDialog(getMainWindow(), {
      title: 'Choose a folder to scan',
      properties: ['openDirectory'],
    })
    return selection.canceled || !selection.filePaths[0]
      ? null
      : workflows.rememberFolder(selection.filePaths[0])
  })

  registerHandler('files:scan-duplicates', async (_event, folderId: string) => {
    if (typeof folderId !== 'string') throw new Error('Choose a folder first.')
    const groups = await workflows.scanDuplicates(folderId)
    const duplicateCount = groups.reduce((count, group) => count + group.files.length, 0)
    await getDatabase().addActivity('files.duplicates', `${duplicateCount} duplicate files`)
    return groups
  })

  registerHandler('updates:check', checkForUpdates)

  registerHandler('updates:download', async () => {
    if (!app.isPackaged) throw new Error('Install an official release to download updates.')
    await autoUpdater.downloadUpdate()
  })
  registerHandler('updates:install', () => {
    if (!app.isPackaged) throw new Error('Install an official release to install updates.')
    autoUpdater.quitAndInstall()
  })
}

async function checkForUpdates(): Promise<UpdateStatus> {
  if (!app.isPackaged) {
    const status = {
      state: 'error',
      message: 'Online updates are checked only from an installed release.',
    } satisfies UpdateStatus
    sendUpdateStatus(status)
    return status
  }
  try {
    const result = await autoUpdater.checkForUpdates()
    if (!result) {
      const status = { state: 'checking', message: 'Checking for updates…' } satisfies UpdateStatus
      sendUpdateStatus(status)
      return status
    }
    if (result.isUpdateAvailable) {
      const status = {
        state: 'available',
        message: `Version ${result.updateInfo.version} is available.`,
        version: result.updateInfo.version,
      } satisfies UpdateStatus
      sendUpdateStatus(status)
      return status
    }
    const status = { state: 'not-available', message: 'You are up to date.' } satisfies UpdateStatus
    sendUpdateStatus(status)
    return status
  } catch (error) {
    const status = {
      state: 'error',
      message: error instanceof Error ? error.message : 'Could not check for updates.',
    } satisfies UpdateStatus
    sendUpdateStatus(status)
    return status
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1060,
    minHeight: 700,
    backgroundColor: '#0d0f12',
    title: 'OmniDesk',
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event, destination) => {
    const destinationUrl = new URL(destination)
    const rendererUrl = process.env.ELECTRON_RENDERER_URL
    const isTrusted =
      app.isPackaged
        ? destinationUrl.href === pathToFileURL(join(currentDirectory, '../renderer/index.html')).href
        : rendererUrl !== undefined && destinationUrl.origin === new URL(rendererUrl).origin
    if (!isTrusted) event.preventDefault()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(join(currentDirectory, '../renderer/index.html'))
  }
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  database = await AppDatabase.open(app.getPath('userData'))
  automaticUpdates = database.getSettings().automaticUpdates
  registerUpdateEvents()
  registerIpcHandlers()
  createWindow()
  if (automaticUpdates) void checkForUpdates()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  if (database) void database.close()
})
