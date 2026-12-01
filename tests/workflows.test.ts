import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument } from 'pdf-lib'
import { afterEach, describe, expect, it } from 'vitest'
import { LocalWorkflows } from '../src/main/workflows'

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'omnidesk-workflows-'))
  temporaryDirectories.push(directory)
  return directory
}

async function createPdf(path: string, pageCount: number): Promise<void> {
  const document = await PDFDocument.create()
  for (let index = 0; index < pageCount; index += 1) document.addPage()
  await writeFile(path, await document.save())
}

describe('LocalWorkflows', () => {
  it('merges selected PDFs and splits the result into individual pages', async () => {
    const directory = await temporaryDirectory()
    const first = join(directory, 'first.pdf')
    const second = join(directory, 'second.pdf')
    const merged = join(directory, 'merged.pdf')
    const splitDirectory = join(directory, 'split')
    await import('node:fs/promises').then(({ mkdir }) => mkdir(splitDirectory))
    await createPdf(first, 1)
    await createPdf(second, 2)

    const workflows = new LocalWorkflows()
    const selected = await workflows.rememberPdfs([first, second])
    await workflows.mergePdfs(selected.map((file) => file.id), merged)
    const mergedPdf = await PDFDocument.load(await readFile(merged))
    expect(mergedPdf.getPageCount()).toBe(3)

    const result = await workflows.splitPdf(selected[1].id, splitDirectory)
    expect(result.pageCount).toBe(2)
    const [pageDirectory] = await readdir(splitDirectory)
    expect(pageDirectory).toContain('second-pages-')
    const splitFiles = await readdir(join(splitDirectory, pageDirectory))
    expect(splitFiles).toEqual(['second-page-001.pdf', 'second-page-002.pdf'])
    for (const file of splitFiles) {
      expect(
        (await PDFDocument.load(await readFile(join(splitDirectory, pageDirectory, file)))).getPageCount(),
      ).toBe(1)
    }
  })

  it('finds only byte-identical files and returns paths relative to the chosen folder', async () => {
    const directory = await temporaryDirectory()
    const root = join(directory, 'scan')
    const nested = join(root, 'nested')
    await import('node:fs/promises').then(({ mkdir }) => mkdir(nested, { recursive: true }))
    await writeFile(join(root, 'copy-a.txt'), 'same contents')
    await writeFile(join(nested, 'copy-b.txt'), 'same contents')
    await writeFile(join(root, 'other.txt'), 'other content')

    const workflows = new LocalWorkflows()
    const selected = workflows.rememberFolder(root)
    await expect(workflows.scanDuplicates(selected.id)).resolves.toEqual([
      { size: 13, files: ['copy-a.txt', 'nested/copy-b.txt'] },
    ])
  })

  it('does not accept an unregistered file or folder token', async () => {
    const workflows = new LocalWorkflows()
    await expect(workflows.mergePdfs(['unknown', 'other'], join(tmpdir(), 'unused.pdf'))).rejects.toThrow(
      'That PDF selection has expired.',
    )
    await expect(workflows.scanDuplicates('unknown')).rejects.toThrow('That folder selection has expired.')
  })

  it('rejects a selected file that is not actually a PDF', async () => {
    const directory = await temporaryDirectory()
    const invalidPdf = join(directory, 'not-a-pdf.pdf')
    await writeFile(invalidPdf, 'plain text')

    await expect(new LocalWorkflows().rememberPdfs([invalidPdf])).rejects.toThrow(
      'not-a-pdf.pdf is not a valid PDF file.',
    )
  })
})
