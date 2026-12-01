import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { AppDatabase } from '../src/main/database'

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

async function createDatabase(): Promise<{ database: AppDatabase; directory: string }> {
  const directory = await mkdtemp(join(tmpdir(), 'omnidesk-db-'))
  temporaryDirectories.push(directory)
  return { database: await AppDatabase.open(directory), directory }
}

describe('AppDatabase', () => {
  it('persists preferences and recent activity across reopen', async () => {
    const { database, directory } = await createDatabase()
    await Promise.all([
      database.setSettings({ language: 'nl', theme: 'light', automaticUpdates: true }),
      database.addActivity('pdf.merge', '2 PDF files'),
      database.addActivity('pdf.split', '3 pages'),
    ])
    await database.close()

    const reopened = await AppDatabase.open(directory)
    try {
      expect(reopened.getSettings()).toEqual({
        language: 'nl',
        theme: 'light',
        automaticUpdates: true,
      })
      expect(reopened.getRecentActivity()).toHaveLength(2)
      expect(reopened.getRecentActivity().map(({ action }) => action).sort()).toEqual(['pdf.merge', 'pdf.split'])
    } finally {
      await reopened.close()
    }
  })

  it('rejects unsupported persisted setting values', async () => {
    const { database } = await createDatabase()
    await expect(
      database.setSettings({ language: 'fr' as 'en', theme: 'dark', automaticUpdates: false }),
    ).rejects.toThrow('Invalid settings value.')
    await database.close()
  })
})
