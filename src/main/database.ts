import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import type { ActivityEntry, AppSettings, Language, Theme } from '../shared/api'

const require = createRequire(import.meta.url)
const wasmDirectory = dirname(require.resolve('sql.js/dist/sql-wasm.wasm'))
const defaultSettings: AppSettings = { language: 'en', theme: 'dark', automaticUpdates: false }

export class AppDatabase {
  private persistenceQueue: Promise<void> = Promise.resolve()

  private constructor(
    private readonly database: Database,
    private readonly filePath: string,
  ) {}

  static async open(userDataPath: string): Promise<AppDatabase> {
    await mkdir(userDataPath, { recursive: true })
    const filePath = join(userDataPath, 'omnidesk.sqlite')
    const SQL: SqlJsStatic = await initSqlJs({
      locateFile: (file) => join(wasmDirectory, file),
    })
    let database: Database
    try {
      database = new SQL.Database(new Uint8Array(await readFile(filePath)))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      database = new SQL.Database()
    }

    const appDatabase = new AppDatabase(database, filePath)
    appDatabase.database.run(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `)
    return appDatabase
  }

  getSettings(): AppSettings {
    const settings = { ...defaultSettings }
    const result = this.database.exec('SELECT key, value FROM settings')
    for (const [key, value] of result[0]?.values ?? []) {
      if (key === 'language' && (value === 'en' || value === 'nl')) settings.language = value as Language
      if (key === 'theme' && (value === 'dark' || value === 'light' || value === 'system')) {
        settings.theme = value as Theme
      }
      if (key === 'automaticUpdates' && (value === 'true' || value === 'false')) {
        settings.automaticUpdates = value === 'true'
      }
    }
    return settings
  }

  async setSettings(settings: AppSettings): Promise<AppSettings> {
    if (
      !['en', 'nl'].includes(settings.language) ||
      !['dark', 'light', 'system'].includes(settings.theme) ||
      typeof settings.automaticUpdates !== 'boolean'
    ) {
      throw new Error('Invalid settings value.')
    }
    const statement = this.database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
    try {
      statement.run(['language', settings.language])
      statement.run(['theme', settings.theme])
      statement.run(['automaticUpdates', String(settings.automaticUpdates)])
    } finally {
      statement.free()
    }
    await this.persist()
    return this.getSettings()
  }

  async addActivity(action: string, detail: string): Promise<void> {
    const statement = this.database.prepare(
      'INSERT INTO activity (action, detail, created_at) VALUES (?, ?, ?)',
    )
    try {
      statement.run([action, detail, new Date().toISOString()])
    } finally {
      statement.free()
    }
    await this.persist()
  }

  getRecentActivity(limit = 20): ActivityEntry[] {
    const statement = this.database.prepare(
      'SELECT id, action, detail, created_at FROM activity ORDER BY id DESC LIMIT ?',
    )
    try {
      statement.bind([Math.max(1, Math.min(100, Math.floor(limit)))])
      const entries: ActivityEntry[] = []
      while (statement.step()) {
        const row = statement.getAsObject()
        entries.push({
          id: Number(row.id),
          action: String(row.action),
          detail: String(row.detail),
          createdAt: String(row.created_at),
        })
      }
      return entries
    } finally {
      statement.free()
    }
  }

  async close(): Promise<void> {
    await this.persist()
    this.database.close()
  }

  private async persist(): Promise<void> {
    const operation = this.persistenceQueue.then(async () => {
      const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`
      await mkdir(dirname(this.filePath), { recursive: true })
      try {
        await writeFile(temporaryPath, this.database.export())
        await rename(temporaryPath, this.filePath)
      } catch (error) {
        try {
          await unlink(temporaryPath)
        } catch (cleanupError) {
          if ((cleanupError as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw new AggregateError([error, cleanupError], 'Could not save the local database or clean up its temporary file.')
          }
        }
        throw error
      }
    })
    this.persistenceQueue = operation
    return operation
  }
}
